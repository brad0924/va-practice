// @vitest-environment jsdom

/**
 * 問答的入口與頁間接線（票 02、票 04、`web-tab-bar/02`）。
 *
 * 這一支釘的是**一輪什麼時候封存**、進問答時該落在哪一頁、標題列膠囊上的那幾本怎麼變成一輪，
 * 以及膠囊換了本之後接到哪裡。答題頁自己的行為由 `quiz-view.test.ts` 顧，膠囊「什麼時候算改了、
 * 問不問」由 `practice-books.test.ts` 顧，這裡只看幾頁之間接起來對不對。
 * 形狀照抄 `spelling-home.test.ts`。
 *
 * 刻意不測的：
 * - **重整頁面之後成績消失**。那是「不寫 localStorage」的另一種說法，由
 *   `spelling-home.test.ts` 那一道守門一起釘住（問答那幾支也在它的名單上）。
 * - **本機那一格存的東西壞掉時怎麼讀**。那是 `createBookPicks()` 的事，由
 *   `core/lib/spelling-books.test.ts` 顧。
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { App } from '../app';
import type { Key } from '@core/i18n';
import { quizHome } from './quiz-home';
import { SETTLE_PAUSE_MS } from './quiz-view';
import { createBookPicks, QUIZ_BOOKS_KEY, SPELLING_BOOKS_KEY } from '@core/lib/spelling-books';
import type { Book, Card } from '@core/lib/types';
import zhHant from '@core/i18n/zh-Hant';

const BOOKS: Book[] = [
  { id: 'b1', name: 'N2 動詞' },
  { id: 'b2', name: '工作用日文' },
];

function card(id: string, text: string, meaning: string, bookId: string): Card {
  return { id, bookId, text, meaning, interval: null, ease: 2.5, due: null };
}

/** 四張卡、四個不同的釋義，分在兩本裡——剛好湊得出一題的四個選項。 */
const CARDS: Card[] = [
  card('c1', 'こがす', '燒焦', 'b1'),
  card('c2', 'とうげ', '山頂', 'b1'),
  card('c3', 'あめ', '雨', 'b2'),
  card('c4', 'たべる', '吃', 'b2'),
];

/**
 * 一個夠問答用的 app。亂數寫死成 0，卡序與選項順序因此每次都一樣。
 *
 * 金鑰預設是 null：沒有金鑰時問答根本不會向 Gemini 發請求，測試不可能外送任何東西。
 * 要測假釋義那一條路（票 06）才給金鑰，同時用 `vi.stubGlobal('fetch', …)` 攔下請求。
 *
 * 挑書那一格用一格記憶體假儲存（`cells`），看得見膠囊有沒有寫進去。一開始沒挑過，讀出來就是全選。
 */
function makeApp(cards: readonly Card[] = CARDS, geminiKey: string | null = null, books: readonly Book[] = BOOKS) {
  const cells = new Map<string, string>();
  const showData = vi.fn();
  const app = {
    gemini: { read: () => geminiKey },
    quizBooks: createBookPicks(
      {
        getItem: (key) => cells.get(key) ?? null,
        setItem: (key, value) => void cells.set(key, value),
        removeItem: (key) => void cells.delete(key),
      },
      QUIZ_BOOKS_KEY,
    ),
    data: { version: 3, books: [...books], cards: [...cards], scopes: { review: [], list: [], stats: [] }, updatedAt: 0 },
    quizRound: null,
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
  root.append(quizHome(app));
  document.body.replaceChildren(root);
  return root;
}

function labels(root: HTMLElement): (string | null)[] {
  return [...root.querySelectorAll('button')].map((node) => node.textContent);
}

/** 開不出一輪時那一頁可能講的三句。 */
const NOTES: Key[] = ['quiz.noCardsNote', 'quiz.noKeyNote', 'quiz.fakesFailedNote'];

/**
 * 目前停在哪一頁。認人靠畫面上的字，不靠 class 名：答題頁有「結束」、成績頁有「再一輪」、
 * 等 Gemini 那一頁與出不了題那一頁各有自己那一句。
 */
function page(root: HTMLElement): 'answer' | 'summary' | 'preparing' | 'noCards' | 'noBooks' {
  if (labels(root).includes(zhHant['quiz.quit'])) return 'answer';
  if (labels(root).includes(zhHant['quiz.again'])) return 'summary';
  if (root.textContent?.includes(zhHant['quiz.preparing'])) return 'preparing';
  if (NOTES.some((key) => root.textContent?.includes(zhHant[key]))) return 'noCards';
  if (root.textContent?.includes(zhHant['quiz.noBooksTitle'])) return 'noBooks';
  throw new Error('認不出這一頁');
}

/** 出不了題那一頁講的是哪一句。 */
const note = (root: HTMLElement) => NOTES.find((key) => root.textContent?.includes(zhHant[key]));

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

/** 點第一個選項，不管點得對不對，再把停留那 1 秒快轉掉。 */
function answerOnce(root: HTMLElement): void {
  const first = [...root.querySelectorAll('footer button')][0] as HTMLButtonElement;
  first.click();
  vi.advanceTimersByTime(SETTLE_PAUSE_MS);
}

/** 成績頁頂上第一格的數字，例如 `0 / 1`。與 `spelling-home.test.ts` 一樣靠 `.tile-num` 找。 */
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
  document.body.replaceChildren();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('進問答時落在哪一頁', () => {
  it('沒有上一輪時直接開始答題，不先挑書', () => {
    expect(page(mount(makeApp()))).toBe('answer');
  });

  it('上一輪還封存著時直接看到成績頁', () => {
    const app = makeApp();
    const first = mount(app);
    press(first, zhHant['quiz.quit']);
    expect(page(first)).toBe('summary');

    // 整個畫面被丟掉，再進來一次——這就是跳去別的畫面又回來。
    expect(page(mount(app))).toBe('summary');
  });

  it('答題途中跳走，回來看到的是那一輪的成績頁，答完的那一題在裡面', () => {
    const app = makeApp();
    const first = mount(app);
    answerOnce(first);
    expect(page(first)).toBe('answer');

    // 不按「結束」，整棵樹被丟掉，沒有人通知這一頁。
    document.body.replaceChildren();
    const back = mount(app);

    expect(page(back)).toBe('summary');
    // 分母的 1 是重點：答完的那一題在裡面。只在收工時封存的話這裡會是 0 / 0。
    expect(ratio(back)).toMatch(/\/ 1$/);
  });

  it('不碰拼字那一格：兩邊的上一輪各自都還在', () => {
    const app = makeApp();
    const spelling = { questions: [], index: 0, slots: [], results: [] };
    app.spellingRound = spelling;

    const root = mount(app);
    press(root, zhHant['quiz.quit']);

    expect(app.spellingRound).toBe(spelling);
    expect(app.quizRound).not.toBeNull();
  });

  it('一本單字本都沒有：指路去資料頁建立，標題列中間不放膠囊', () => {
    const app = makeApp([], null, []);
    const root = mount(app);

    expect(page(root)).toBe('noBooks');
    expect(pill(root)).toBeNull();
    press(root, zhHant['books.goCreate']);
    expect(app.showData).toHaveBeenCalledTimes(1);
    expect(app.keyHandler).toBeNull();
  });

  it('練完一輪後把單字本刪光：給指路那一頁，不給成績頁，那一輪也放掉', () => {
    const app = makeApp();
    press(mount(app), zhHant['quiz.quit']);

    app.data.books.length = 0;
    app.data.cards.length = 0;

    expect(page(mount(app))).toBe('noBooks');
    expect(app.quizRound).toBeNull();
  });
});

describe('膠囊上的那幾本', () => {
  it('一輪只出那幾本的卡', () => {
    const app = makeApp();
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]'); // 只有「N2 動詞」的兩張
    const root = mount(app);

    answerOnce(root);
    answerOnce(root);

    // 兩題就結算。四張全出的話，這時還停在答題頁。
    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 2$/);
  });

  it('干擾照樣從全部卡片抽：只挑一本兩張卡也出得了題', () => {
    const app = makeApp();
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]');
    const root = mount(app);

    expect(page(root)).toBe('answer');
    expect(root.querySelectorAll('footer button')).toHaveLength(4); // 選項排在 footer，「結束」不在這裡
  });

  it('答題頁、成績頁、出不了題那一頁的標題列都有膠囊，印的是問答那一組', () => {
    const app = makeApp();
    app.cells.set(QUIZ_BOOKS_KEY, '["b2"]');
    const root = mount(app);
    expect(pill(root)!.textContent).toContain('工作用日文');

    press(root, zhHant['quiz.quit']);
    expect(pill(root)!.textContent).toContain('工作用日文');

    const barren = mount(makeApp([]));
    expect(page(barren)).toBe('noCards');
    expect(pill(barren)).not.toBeNull();
  });

  it('與拼字挑的分開記：在膠囊上換了本，拼字那一格一個字都沒動', () => {
    const app = makeApp();
    app.cells.set(SPELLING_BOOKS_KEY, '["b1"]');
    const root = mount(app);

    switchBook(root, 0); // 取消「N2 動詞」

    expect(app.cells.get(QUIZ_BOOKS_KEY)).toBe('["b2"]');
    expect(app.cells.get(SPELLING_BOOKS_KEY)).toBe('["b1"]');
  });
});

describe('答題途中在膠囊上換了本', () => {
  it('按確定：寫回本機，用新的本重開一輪，已經答的題不計', () => {
    const app = makeApp();
    const root = mount(app);
    answerOnce(root);

    switchBook(root, 1); // 取消「工作用日文」，只剩「N2 動詞」的兩張

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(page(root)).toBe('answer');
    answerOnce(root);
    answerOnce(root);
    // 新的一輪兩題；剛才答的那一題不在裡面。
    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 2$/);
  });

  it('按取消：留在同一題，本機那一格不寫', () => {
    answer = false;
    const app = makeApp();
    const root = mount(app);
    const term = root.querySelector('.quiz-term')!;

    switchBook(root, 1);

    expect(term.isConnected).toBe(true);
    expect(app.cells.has(QUIZ_BOOKS_KEY)).toBe(false);
  });
});

describe('選單開著時不跳頁', () => {
  it('最後一題時間到：不跳去成績頁，等選單收起來才跳', () => {
    const app = makeApp();
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]'); // 兩張兩題
    const root = mount(app);
    answerOnce(root);
    pill(root)!.click();

    // 碼表照跑：最後一題逾時、停留那一段也過完了，本來這時已經在成績頁。
    vi.advanceTimersByTime(60_000);
    expect(page(root)).toBe('answer');

    pill(root)!.click();
    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 2$/);
  });

  it('等 Gemini 的時候回覆到了：選單收起來才進答題頁', async () => {
    let reply: (response: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (reply = resolve))));
    const root = mount(makeApp([card('c1', 'こがす', '燒焦', 'b1')], 'key'));
    expect(page(root)).toBe('preparing');
    pill(root)!.click();

    reply(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ cards: [{ term: 'こがす', fakes: ['洗乾淨', '曬乾', '冷凍'] }] }) }] } }],
        }),
      ),
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(page(root)).toBe('preparing');

    pill(root)!.click();
    expect(page(root)).toBe('answer');
  });
});

describe('成績頁上在膠囊上換了本', () => {
  it('按確定：用新的本開一輪，那一份成績就不見了', () => {
    const app = makeApp();
    const root = mount(app);
    answerOnce(root);
    press(root, zhHant['quiz.quit']);

    switchBook(root, 0);

    expect(page(root)).toBe('answer');
    expect(app.quizRound).toBeNull();
  });

  it('按取消：成績還在', () => {
    answer = false;
    const app = makeApp();
    const root = mount(app);
    answerOnce(root);
    press(root, zhHant['quiz.quit']);

    switchBook(root, 0);

    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 1$/);
    expect(app.cells.has(QUIZ_BOOKS_KEY)).toBe(false);
  });

  it('沒有「換單字本」那一顆，「再一輪」還在', () => {
    const root = mount(makeApp());
    press(root, zhHant['quiz.quit']);

    const buttons = [...root.querySelectorAll('footer button')].map((node) => node.textContent);
    expect(buttons).toEqual([zhHant['quiz.again']]);
  });
});

describe('出不了題：整頁換成那一句說明', () => {
  it('膠囊上的本裡沒有寫了釋義的卡：印「換幾本」那一句，不開一輪', () => {
    // 「工作用日文」只有一張沒寫釋義的卡；整個 app 的釋義仍然湊得滿四個。
    const app = makeApp([...CARDS.filter((one) => one.bookId === 'b1'), card('c3', 'あめ', '  ', 'b2'), card('c5', 'みず', '水', 'b1'), card('c6', 'ひ', '火', 'b1')]);
    app.cells.set(QUIZ_BOOKS_KEY, '["b2"]');
    const root = mount(app);

    expect(page(root)).toBe('noCards');
    expect(note(root)).toBe('quiz.noCardsNote');
    expect(app.quizRound).toBeNull();
  });

  it('一張卡都沒有時也是同一句', () => {
    const root = mount(makeApp([]));

    expect(note(root)).toBe('quiz.noCardsNote');
  });

  it('整個 app 湊不出四個不同的釋義、又沒設 Gemini 金鑰時，那一句改講「可以去設金鑰」', () => {
    // 三張卡，其中兩張釋義相同：只有兩個不同的釋義。
    const few = [card('c1', 'こがす', '燒焦', 'b1'), card('c2', 'やく', '燒焦', 'b1'), card('c3', 'あめ', '雨', 'b2')];
    const doFetch = vi.fn();
    vi.stubGlobal('fetch', doFetch);

    const root = mount(makeApp(few));

    expect(note(root)).toBe('quiz.noKeyNote');
    expect(doFetch).not.toHaveBeenCalled();
  });

  it('在膠囊上換了本就直接重試，不問', () => {
    const app = makeApp([...CARDS.filter((one) => one.bookId === 'b1'), card('c5', 'みず', '水', 'b1'), card('c6', 'ひ', '火', 'b1')]);
    app.cells.set(QUIZ_BOOKS_KEY, '["b2"]'); // 這一本是空的
    const root = mount(app);
    expect(page(root)).toBe('noCards');

    switchBook(root, 0); // 勾上「N2 動詞」

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(page(root)).toBe('answer');
  });

  it('「再一輪」時卡已經刪到出不了題，也給那一頁', () => {
    const app = makeApp();
    const root = mount(app);
    press(root, zhHant['quiz.quit']);

    app.data.cards.length = 0;
    press(root, zhHant['quiz.again']);

    expect(note(root)).toBe('quiz.noCardsNote');
  });

  it('沒有快捷鍵，明寫成 null', () => {
    const app = makeApp([]);
    mount(app);

    expect(app.keyHandler).toBeNull();
  });
});

describe('釋義湊不到四個時，請 Gemini 補假釋義（票 06）', () => {
  /** 只有一張卡：整個 app 只有一個釋義，差三個。這張票的起點就是這個環境。 */
  const ONE = [card('c1', 'こがす', '燒焦', 'b1')];

  /** Gemini 成功時的回覆外殼，裡面那份是模型照 `FAKES_SCHEMA` 回的東西。 */
  function geminiReply(value: unknown): Response {
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }));
  }

  /** 攔下 fetch，回一份替 `ONE` 那張卡編好的假釋義。回傳的 mock 數得出被叫了幾次。 */
  function geminiAnswers() {
    const doFetch = vi.fn(async () => geminiReply({ cards: [{ term: 'こがす', fakes: ['洗乾淨', '曬乾', '冷凍'] }] }));
    vi.stubGlobal('fetch', doFetch);
    return doFetch;
  }

  /** 等 Gemini 那一趟回來：把排在後面的 promise 全部跑完。 */
  const settleGemini = () => vi.advanceTimersByTimeAsync(0);

  /** 答題頁上四個選項的字。 */
  const options = (root: HTMLElement) => [...root.querySelectorAll('footer button')].map((node) => node.textContent);

  it('有金鑰、Gemini 回得來：開得出一輪，四個選項是正解加三個假釋義', async () => {
    geminiAnswers();
    const root = mount(makeApp(ONE, 'key'));
    await settleGemini();

    expect(page(root)).toBe('answer');
    expect(options(root).sort()).toEqual(['冷凍', '曬乾', '洗乾淨', '燒焦'].sort());
  });

  it('整個 app 有四個以上不同的釋義時，即使有金鑰也一個請求都不發', () => {
    const doFetch = geminiAnswers();

    expect(page(mount(makeApp(CARDS, 'key')))).toBe('answer');
    expect(doFetch).not.toHaveBeenCalled();
  });

  it('等 Gemini 的期間給「正在準備」那一頁，答題頁（連同碼表）還沒出現', () => {
    // 一個永遠不回的 fetch：停在等待的那一刻。
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));

    const root = mount(makeApp(ONE, 'key'));

    expect(page(root)).toBe('preparing');
    expect(pill(root)).not.toBeNull();
  });

  it('膠囊上的那幾本才送去補：沒挑到的卡不出題，也不送出去', async () => {
    // 兩本各一張卡，整個 app 只有兩個釋義。只挑「N2 動詞」時，只有こがす那張要補。
    const doFetch = geminiAnswers();
    const app = makeApp([...ONE, card('c3', 'あめ', '雨', 'b2')], 'key');
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]');

    const root = mount(app);
    await settleGemini();

    const sent = JSON.stringify(doFetch.mock.calls[0]);
    expect(sent).toContain('こがす');
    expect(sent).not.toContain('あめ');
    expect(page(root)).toBe('answer');
  });

  it.each([
    ['連不上', async () => Promise.reject(new TypeError('Failed to fetch'))],
    ['金鑰不對', async () => new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 400 })],
    ['回覆的形狀不對', async () => geminiReply({ cards: [] })],
  ])('%s：給說明頁，那一句講「這次沒補成」，不封存任何東西', async (_, respond) => {
    vi.stubGlobal('fetch', vi.fn(respond));
    const app = makeApp(ONE, 'key');

    const root = mount(app);
    await settleGemini();

    expect(note(root)).toBe('quiz.fakesFailedNote');
    expect(app.quizRound).toBeNull();
  });

  it('等到一半跳去別的畫面：回覆晚到也不換頁、不搶鍵盤', async () => {
    let reply: (response: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (reply = resolve))));
    const app = makeApp(ONE, 'key');
    mount(app);

    // 整棵樹被丟掉，沒有人通知這一頁——這就是跳去別的畫面。那個畫面接手了鍵盤。
    document.body.replaceChildren();
    const otherScreen = () => {};
    app.keyHandler = otherScreen;
    reply(geminiReply({ cards: [{ term: 'こがす', fakes: ['洗乾淨', '曬乾', '冷凍'] }] }));
    await settleGemini();

    // 晚到的回覆若照樣建出答題頁，答題頁一出生就會把鍵盤清成 null。
    expect(app.keyHandler).toBe(otherScreen);
    expect(app.quizRound).toBeNull();
  });

  it('等到一半在膠囊上換了本：不問，用新的本重來，晚到的回覆丟掉', async () => {
    let reply: (response: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (reply = resolve))));
    // 「工作用日文」只有一張沒寫釋義的卡：換過去是一眼就判得出來的「出不了題」，不必再等 Gemini。
    const app = makeApp([...ONE, card('c3', 'あめ', '  ', 'b2')], 'key');
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]');
    const root = mount(app);
    expect(page(root)).toBe('preparing');

    // 換成只有「工作用日文」：同一次打開裡先勾它、再取消「N2 動詞」——只剩一本時那一本鎖著，
    // 順序反過來就取消不掉。每勾一下選單就重畫一次，因此每一步都重新找勾選框。
    const tick = (index: number) =>
      root.querySelectorAll('.book-filter-check')[index + 1]!.dispatchEvent(new Event('change', { bubbles: true }));
    pill(root)!.click();
    tick(1);
    tick(0);
    pill(root)!.click();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(note(root)).toBe('quiz.noCardsNote');

    reply(geminiReply({ cards: [{ term: 'こがす', fakes: ['洗乾淨', '曬乾', '冷凍'] }] }));
    await settleGemini();

    // 晚到的回覆若照樣換頁，會用舊的那本開出一輪答題頁。
    expect(note(root)).toBe('quiz.noCardsNote');
  });
});

describe('一輪怎麼跑完', () => {
  it('每一張卡都出過一次之後自動跳出成績', () => {
    const root = mount(makeApp());

    for (let asked = 0; asked < CARDS.length - 1; asked += 1) answerOnce(root);
    expect(page(root)).toBe('answer');

    answerOnce(root);

    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 4$/);
  });

  it('中途按「結束」也跳出成績，正在答的那一題不算進去', () => {
    const root = mount(makeApp());

    press(root, zhHant['quiz.quit']);

    expect(page(root)).toBe('summary');
    expect(ratio(root)).toBe('0 / 0');
  });
});

describe('成績頁的「再一輪」', () => {
  it('直接回答題頁', () => {
    const root = mount(makeApp());
    press(root, zhHant['quiz.quit']);

    press(root, zhHant['quiz.again']);

    expect(page(root)).toBe('answer');
  });

  it('用同一批單字本重來', () => {
    const app = makeApp();
    app.cells.set(QUIZ_BOOKS_KEY, '["b1"]'); // 只有「N2 動詞」的兩張
    const root = mount(app);
    press(root, zhHant['quiz.quit']);

    press(root, zhHant['quiz.again']);
    answerOnce(root);
    answerOnce(root);

    expect(page(root)).toBe('summary');
    expect(ratio(root)).toMatch(/\/ 2$/);
  });

  it('重新讀一次卡片：中途加的卡，下一輪吃得到', () => {
    const app = makeApp();
    const root = mount(app);
    press(root, zhHant['quiz.quit']);

    app.data.cards.push(card('c5', 'みず', '水', 'b1'));
    press(root, zhHant['quiz.again']);
    for (let asked = 0; asked < CARDS.length; asked += 1) answerOnce(root);

    // 五張卡五題，第五題結算完才跳成績。只洗舊的四張的話，這時已經在成績頁了。
    expect(page(root)).toBe('answer');
  });

  it('按下去之後一題都還沒答就跳走，不會拿上一輪的成績冒充這一輪', () => {
    const app = makeApp();
    const root = mount(app);
    answerOnce(root);
    press(root, zhHant['quiz.quit']);
    press(root, zhHant['quiz.again']);

    document.body.replaceChildren();

    expect(page(mount(app))).toBe('answer');
  });
});
