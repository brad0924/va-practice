// @vitest-environment jsdom

/**
 * 拼字的入口與島內接線（票 05、`web-tab-bar/02`）。
 *
 * 這一支釘的是**一輪什麼時候封存、什麼時候被放掉**、進拼字時該落在哪一頁，以及標題列
 * 膠囊換了本之後接到哪裡。答題頁與成績頁各自的行為由 `spelling-view.test.ts`、
 * `spelling-summary.test.ts` 顧，膠囊「什麼時候算改了、問不問」由 `practice-books.test.ts` 顧，
 * 這裡只看它們接起來對不對。
 *
 * 上 jsdom 的理由是換頁的手法本身就是 DOM 的事：每一頁把自己原地換掉（`replaceWith`），
 * 而不是包一層容器。離開 DOM 這件事不成立（`ADR-0014`）。
 *
 * 刻意不測的：
 * - **重整頁面之後成績消失**。那是「不寫 localStorage」的另一種說法，由底下那條
 *   守門測試釘住；真的重整一次要整台瀏覽器，jsdom 演不出來。
 * - **本機那一格存的東西壞掉時怎麼讀**。那是 `createBookPicks()` 的事，由
 *   `core/lib/spelling-books.test.ts` 顧。
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { App } from '../app';
import { spellingHome } from './spelling-home';
import { createSpellingBooks, SPELLING_BOOKS_KEY } from '@core/lib/spelling-books';
import { STORAGE_KEY } from '@core/lib/storage';
import type { Book, Card } from '@core/lib/types';
import zhHant from '@core/i18n/zh-Hant';

const BOOKS: Book[] = [
  { id: 'b1', name: 'N2 動詞' },
  { id: 'b2', name: '工作用日文' },
];

function card(id: string, text: string, meaning: string, bookId: string): Card {
  return { id, bookId, text, meaning, interval: null, ease: 2.5, due: null };
}

/** 兩本各一張，都是純假名，因此兩張都出得了題。 */
const CARDS: Card[] = [
  card('c1', 'こがす', '燒焦、烤焦', 'b1'),
  card('c2', 'とうげ', '山頂', 'b2'),
];

/**
 * 一個夠拼字用的 app。亂數寫死成 0，一輪的卡序與磚序因此每次都一樣——
 * 「點第幾塊磚」才講得出「點的是哪個假名」。
 *
 * 挑書那一格用一格記憶體假儲存（`cells`），看得見膠囊有沒有寫進去。一開始沒挑過，讀出來就是全選。
 */
function makeApp(cards: readonly Card[] = CARDS, books: readonly Book[] = BOOKS) {
  const cells = new Map<string, string>();
  const showData = vi.fn();
  const app = {
    data: { version: 3, books: [...books], cards: [...cards], scopes: { review: [], list: [], stats: [] }, updatedAt: 0 },
    spellingBooks: createSpellingBooks({
      getItem: (key) => cells.get(key) ?? null,
      setItem: (key, value) => void cells.set(key, value),
      removeItem: (key) => void cells.delete(key),
    }),
    spellingRound: null,
    now: () => new Date(),
    random: () => 0,
    keyHandler: (() => {}) as App['keyHandler'],
    showData,
  } as unknown as App;
  return Object.assign(app, { cells, showData });
}

/** 把入口掛上文件。掛上去才換得動頁——`replaceWith()` 對沒有父節點的元素什麼都不做。 */
function mount(app: App): HTMLElement {
  const root = document.createElement('div');
  root.append(spellingHome(app));
  document.body.replaceChildren(root);
  return root;
}

/** 目前停在哪一頁。每一頁各有一樣只有自己有的東西，拿它當認人的記號。 */
function page(root: HTMLElement): 'answer' | 'summary' | 'noCards' | 'noBooks' {
  if (root.querySelector('.kana-field')) return 'answer';
  if (root.querySelector('.tiles')) return 'summary';
  if (root.textContent?.includes(zhHant['spelling.noCards'])) return 'noCards';
  if (root.textContent?.includes(zhHant['spelling.noBooksTitle'])) return 'noBooks';
  throw new Error('認不出這一頁');
}

function press(root: HTMLElement, label: string): void {
  const found = [...root.querySelectorAll('button')].find((node) => node.textContent === label);
  if (found === undefined) throw new Error(`畫面上找不到「${label}」`);
  found.click();
}

/** 標題列上那顆膠囊。沒有就是 null。 */
const pill = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('header .book-filter-toggle');

/**
 * 在標題列膠囊上改選：打開、把第 index 本勾或取消、收起來。
 * 第 0 顆是「全部」，單字本從第 1 顆起。收起來那一下才算數（`web-tab-bar/02` 決定 5）。
 */
function switchBook(root: HTMLElement, index: number): void {
  pill(root)!.click();
  const checks = root.querySelectorAll<HTMLInputElement>('.book-filter-check');
  checks[index + 1]!.dispatchEvent(new Event('change', { bubbles: true }));
  pill(root)!.click();
}

/** 把手上這一題拼完，不管拼得對不對：照順序把磚點滿為止。 */
function fillSlots(root: HTMLElement): void {
  const tiles = [...root.querySelectorAll<HTMLButtonElement>('.kana-tile')];
  for (const tile of tiles) {
    if (root.querySelectorAll('.slot:empty').length === 0) break;
    if (!tile.disabled) tile.click();
  }
}

/** 拼完一題，再把收尾之後停留的那一段快轉掉。 */
function spellOnce(root: HTMLElement): void {
  fillSlots(root);
  vi.advanceTimersByTime(2000);
}

const ratio = (root: HTMLElement) => root.querySelector('.tile-num')!.textContent;

/** `confirm()` 的回答。每一條測試開頭都是「確定」，要測取消的那幾條自己改。 */
let answer = true;
const confirmSpy = vi.fn(() => answer);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T09:00:00Z'));
  answer = true;
  confirmSpy.mockClear();
  vi.stubGlobal('confirm', confirmSpy);
});

afterEach(() => {
  // 先把畫面拆掉再收假時鐘：答題頁的碼表靠 `isConnected` 自癒，脫離文件的那一下才停。
  document.body.replaceChildren();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('進拼字時落在哪一頁', () => {
  it('沒有上一輪時直接開始答題，不先挑書', () => {
    expect(page(mount(makeApp()))).toBe('answer');
  });

  it('上一輪還封存著時直接看到成績頁', () => {
    const app = makeApp();
    // 練到一半跳去卡片畫面，那一輪照樣封存（spec 決定 12）。回來看到的就是它。
    const first = mount(app);
    press(first, zhHant['spelling.quit']);
    expect(page(first)).toBe('summary');

    // 整個畫面被丟掉，再進來一次——這就是跳去別的畫面又回來。
    expect(page(mount(app))).toBe('summary');
  });

  it('練到一半直接跳走，那一輪照樣封存，回來看得到已經拼完的那幾題', () => {
    const app = makeApp();
    const first = mount(app);

    // 拼完第一題就跳去別的畫面——不按「結束」，整棵樹被丟掉，沒有人通知這一頁。
    spellOnce(first);
    document.body.replaceChildren();

    const back = mount(app);

    expect(page(back)).toBe('summary');
    // 分母的 1 是重點：拼完的那一題在裡面。只在收工時封存的話這裡會是 0 / 0，
    // 中途跳走等於白練。分子是 0 因為 `fillSlots()` 照磚的順序硬填，拼出來的是錯的。
    expect(ratio(back)).toBe('0 / 1');
  });

  it('一題都還沒拼完就跳走，不會拿上一輪的成績冒充這一輪', () => {
    const app = makeApp();
    const first = mount(app);
    press(first, zhHant['spelling.quit']);
    press(first, zhHant['spelling.again']);

    // 新的一輪還沒有任何一題結算過，這時跳走就是白練一場。回來開的是新的一輪。
    document.body.replaceChildren();

    expect(page(mount(app))).toBe('answer');
  });

  it('一本單字本都沒有：指路去資料頁建立，標題列中間不放膠囊', () => {
    const app = makeApp([], []);
    const root = mount(app);

    expect(page(root)).toBe('noBooks');
    expect(pill(root)).toBeNull();
    press(root, zhHant['books.goCreate']);
    expect(app.showData).toHaveBeenCalledTimes(1);
  });

  it('練完一輪後把單字本刪光：給指路那一頁，不給成績頁，那一輪也放掉', () => {
    const app = makeApp();
    press(mount(app), zhHant['spelling.quit']);

    app.data.books.length = 0;
    app.data.cards.length = 0;

    expect(page(mount(app))).toBe('noBooks');
    // 放掉了：之後建了新本再進來，不會冒出那一份舊成績。
    app.data.books.push(...BOOKS);
    app.data.cards.push(...CARDS);
    expect(page(mount(app))).toBe('answer');
  });
});

describe('標題列中間是單字本膠囊', () => {
  it('答題頁、成績頁、出不了題那一頁都有，印的是拼字那一組', () => {
    const app = makeApp();
    app.cells.set(SPELLING_BOOKS_KEY, '["b2"]');

    const root = mount(app);
    expect(pill(root)!.textContent).toContain('工作用日文');

    press(root, zhHant['spelling.quit']);
    expect(pill(root)!.textContent).toContain('工作用日文');

    const barren = mount(makeApp([]));
    expect(page(barren)).toBe('noCards');
    expect(pill(barren)).not.toBeNull();
  });
});

describe('答題途中在膠囊上換了本', () => {
  it('按確定：寫回本機，用新的本重開一輪', () => {
    const app = makeApp();
    const root = mount(app);

    switchBook(root, 1); // 取消「工作用日文」，只剩「N2 動詞」那一張

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(app.cells.get(SPELLING_BOOKS_KEY)).toBe('["b1"]');
    expect(page(root)).toBe('answer');
    // 一張卡一題就收工。兩張全出的話，拼完這一題還停在答題頁。
    spellOnce(root);
    expect(page(root)).toBe('summary');
    expect(ratio(root)).toBe('0 / 1');
  });

  it('已經拼完的題不計：換了之後跳走，回來不是剛才那一輪的成績', () => {
    const app = makeApp();
    const root = mount(app);
    spellOnce(root);

    switchBook(root, 1);
    document.body.replaceChildren();

    expect(page(mount(app))).toBe('answer');
  });

  it('按取消：留在同一題，本機那一格不寫', () => {
    answer = false;
    const app = makeApp();
    const root = mount(app);
    const meaning = root.querySelector('.prompt-meaning')!;
    const before = meaning.textContent;

    switchBook(root, 1);

    expect(meaning.isConnected).toBe(true);
    expect(meaning.textContent).toBe(before);
    expect(app.cells.has(SPELLING_BOOKS_KEY)).toBe(false);
  });
});

describe('選單開著時最後一題收工', () => {
  /** 只挑「N2 動詞」那一本：一張卡一題，時間到就是最後一題收工。 */
  function oneQuestion() {
    const app = makeApp();
    app.cells.set(SPELLING_BOOKS_KEY, '["b1"]');
    return app;
  }

  it('不跳去成績頁，等選單收起來才跳', () => {
    const root = mount(oneQuestion());
    pill(root)!.click();

    // 碼表照跑：這一題逾時、停留那一段也過完了，本來這時已經在成績頁。
    vi.advanceTimersByTime(60_000);
    expect(page(root)).toBe('answer');

    pill(root)!.click();
    expect(page(root)).toBe('summary');
    expect(ratio(root)).toBe('0 / 1');
  });

  it('收起來時換了本並按確定：直接用新的本重開，不先跳成績頁', () => {
    const app = oneQuestion();
    const root = mount(app);
    pill(root)!.click();
    vi.advanceTimersByTime(60_000);

    // 同一次打開裡勾上「工作用日文」：兩本兩題。
    root.querySelectorAll('.book-filter-check')[2]!.dispatchEvent(new Event('change', { bubbles: true }));
    pill(root)!.click();

    expect(page(root)).toBe('answer');
    spellOnce(root);
    expect(page(root)).toBe('answer');
  });
});

describe('成績頁上在膠囊上換了本', () => {
  it('按確定：用新的本開一輪，那一份成績就不見了', () => {
    const app = makeApp();
    const root = mount(app);
    spellOnce(root);
    press(root, zhHant['spelling.quit']);

    switchBook(root, 0); // 取消「N2 動詞」

    expect(page(root)).toBe('answer');
    document.body.replaceChildren();
    expect(page(mount(app))).toBe('answer');
  });

  it('按取消：成績還在', () => {
    answer = false;
    const app = makeApp();
    const root = mount(app);
    spellOnce(root);
    press(root, zhHant['spelling.quit']);

    switchBook(root, 0);

    expect(page(root)).toBe('summary');
    expect(ratio(root)).toBe('0 / 1');
    expect(app.cells.has(SPELLING_BOOKS_KEY)).toBe(false);
  });

  it('沒有「換單字本」那一顆，「再一輪」還在', () => {
    const root = mount(makeApp());
    press(root, zhHant['spelling.quit']);

    const labels = [...root.querySelectorAll('footer button')].map((node) => node.textContent);
    expect(labels).toEqual([zhHant['spelling.again']]);
  });
});

describe('挑到的本出不了題', () => {
  /** 有漢字卻沒標讀音，拿不出正解，因此出不了題（spec 決定 16）。 */
  const NO_READING = card('c9', '漢字', '中文字', 'b1');

  it('空的單字本：給那一頁說明，不停在空的答題頁，也不封存任何東西', () => {
    const app = makeApp([]);
    const root = mount(app);

    expect(page(root)).toBe('noCards');
    expect(app.spellingRound).toBeNull();
  });

  it('全是沒標讀音的卡：同一頁、同一句', () => {
    expect(page(mount(makeApp([NO_READING])))).toBe('noCards');
  });

  it('在膠囊上換了本就直接重試，不問', () => {
    const app = makeApp([NO_READING, card('c2', 'とうげ', '山頂', 'b2')]);
    app.cells.set(SPELLING_BOOKS_KEY, '["b1"]');
    const root = mount(app);
    expect(page(root)).toBe('noCards');

    switchBook(root, 1); // 勾上「工作用日文」

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(page(root)).toBe('answer');
  });

  it('「再一輪」時那幾本已經一張卡都拿不出來，也給那一頁', () => {
    const app = makeApp();
    const root = mount(app);
    press(root, zhHant['spelling.quit']);

    app.data.cards.length = 0;
    press(root, zhHant['spelling.again']);

    expect(page(root)).toBe('noCards');
  });
});

describe('一輪怎麼跑完', () => {
  it('每一張卡都出過一次之後自動跳出成績', () => {
    const root = mount(makeApp());

    // 兩張卡各一題。收尾之後會停留一下再進下一題，因此每一題都要把那段快轉掉。
    spellOnce(root);
    expect(page(root)).toBe('answer');

    spellOnce(root);

    expect(page(root)).toBe('summary');
  });

  it('中途按「結束」也跳出成績，正在拼的那一題不算進去', () => {
    const root = mount(makeApp());

    press(root, zhHant['spelling.quit']);

    expect(page(root)).toBe('summary');
    // 一題都還沒結算，因此是 0 / 0——正在拼的那一題沒被拼錯，只是還沒發生。
    expect(ratio(root)).toBe('0 / 0');
  });
});

describe('成績頁的「再一輪」', () => {
  it('直接回答題頁', () => {
    const root = mount(makeApp());
    press(root, zhHant['spelling.quit']);

    press(root, zhHant['spelling.again']);

    expect(page(root)).toBe('answer');
  });

  it('開的是同一批單字本，不是上一輪那幾張卡的複本', () => {
    const app = makeApp();
    const root = mount(app);
    press(root, zhHant['spelling.quit']);

    // 中途去卡片頁加的卡，下一輪就該吃得到——所以是重新讀一次那幾本，不是把舊的再洗一次。
    app.data.cards.push(card('c3', 'あめ', '雨', 'b1'));
    press(root, zhHant['spelling.again']);
    spellOnce(root);
    spellOnce(root);
    expect(page(root)).toBe('answer');

    spellOnce(root);

    // 三張卡三題，第三題結算完才跳成績。只洗舊的兩張的話，上一步就已經到成績頁了。
    expect(page(root)).toBe('summary');
  });
});

describe('不碰跟著備份走的那份資料', () => {
  it('膠囊換了本只寫本機自己那一格，`AppData` 一個字都沒動', () => {
    const app = makeApp();
    app.cells.set(STORAGE_KEY, 'the-real-data');
    const before = JSON.stringify(app.data);
    const root = mount(app);

    switchBook(root, 0);

    expect(JSON.stringify(app.data)).toBe(before);
    expect(app.cells.get(STORAGE_KEY)).toBe('the-real-data');
    expect(app.cells.get(SPELLING_BOOKS_KEY)).toBe('["b2"]');
  });
});

describe('鍵盤', () => {
  it('出不了題那一頁與零本那一頁都沒有快捷鍵，明寫成 null', () => {
    const barren = makeApp([]);
    mount(barren);
    expect(barren.keyHandler).toBeNull();

    const empty = makeApp([], []);
    mount(empty);
    expect(empty.keyHandler).toBeNull();
  });
});

/**
 * 從入口出發、順著 `./x` 一路 import 得到的每一支畫面檔（含入口自己）。
 *
 * 一路往下追而不是只看入口的鄰居：問答 spec 要的是「也不從別的畫面繞路 import 到」，
 * 繞兩層才碰到 `storage.ts` 一樣是碰到。`../app` 那一行是 `import type`，
 * 不在 `./` 底下，因此本來就不會被追進去。
 */
function reachable(entry: string): string[] {
  const seen = new Set<string>([entry]);
  const queue = [entry];
  for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
    const source = readFileSync(`src/ui/${name}.ts`, 'utf8');
    for (const hit of source.matchAll(/from '\.\/([a-z-]+)'/g)) {
      if (seen.has(hit[1]!)) continue;
      seen.add(hit[1]!);
      queue.push(hit[1]!);
    }
  }
  return [...seen];
}

/**
 * 拼字與問答兩條線共用這一道守門（問答票 02：擴充這一道，不另寫一道）。
 * 兩種練法都不動排程、成績都不落地，理由同一份（`ADR-0021`）。
 */
describe.each([
  ['拼字', 'spelling-home', ['spelling-home', 'spelling-books', 'spelling-summary', 'spelling-view', 'practice-books']],
  ['問答', 'quiz-home', ['quiz-home', 'quiz-books', 'quiz-summary', 'quiz-view', 'practice-books']],
])('%s這一條線碰不到的東西', (_, entry, pages) => {
  it('成績不落地：入口與它一路接得到的每一支畫面，都不 import storage.ts', () => {
    // spec 決定 26 與 `ADR-0021`。幾頁互相認得，只要有一頁破例，整條線就等於碰了排程。
    const reached = reachable(entry);
    expect(reached).toEqual(expect.arrayContaining(pages));
    expect(reached).not.toContain('review-view');
    for (const name of reached) {
      expect(readFileSync(`src/ui/${name}.ts`, 'utf8'), name).not.toMatch(/from '@core\/lib\/storage'/);
    }
  });

  it('那一輪不寫進本機任何一格，重整之後就沒了', () => {
    // spec 決定 26。拼字這條線只有「挑了哪幾本」那一格會落地，而那一格走注入的
    // `app.spellingBooks`（票 04）；問答那一格同理走 `app.quizBooks`（問答票 04）。
    // 畫面自己一行都不該直接碰瀏覽器的儲存空間。
    for (const name of pages) {
      expect(readFileSync(`src/ui/${name}.ts`, 'utf8'), name).not.toMatch(/localStorage|sessionStorage/);
    }
  });
});
