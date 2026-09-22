// @vitest-environment jsdom

/**
 * 拼字與問答標題列那顆單字本膠囊（`web-tab-bar/02`）。
 *
 * 釘的是「什麼時候算改了」與「改了之後怎麼辦」：選單裡勾幾本都不動，收起來那一下才比對；
 * 有東西會丟掉的那幾頁先問一句，按確定才寫回本機並重開，按取消就退回原本的勾選。
 * 上 jsdom 的理由是整件事都是接線——勾選框、開合、`confirm()`（`ADR-0014`）。
 *
 * 刻意不測的：
 * - **膠囊長什麼樣、選單裡怎麼鎖最後一本**。那是 `bookFilter` 的事，由 `book-filter.test.ts` 顧。
 * - **重開之後落在哪一頁**。那是 `spelling-home.ts`、`quiz-home.ts` 的事，由它們的測試顧。
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { practiceBooks } from './practice-books';
import { createBookPicks } from '@core/lib/spelling-books';
import type { Book } from '@core/lib/types';

const BOOKS: Book[] = [
  { id: 'a', name: 'JLPT N2' },
  { id: 'b', name: '工作用日文' },
];

const KEY = 'picks';

function mount(ask: boolean) {
  const cells = new Map<string, string>();
  const picks = createBookPicks(
    {
      getItem: (key) => cells.get(key) ?? null,
      setItem: (key, value) => void cells.set(key, value),
      removeItem: (key) => void cells.delete(key),
    },
    KEY,
  );
  const restart = vi.fn();
  const node = practiceBooks(BOOKS, picks, 'spelling.switchBooksConfirm', { ask, restart });
  document.body.replaceChildren(node);
  return { cells, picks, restart };
}

const toggle = () => document.querySelector<HTMLButtonElement>('.book-filter-toggle')!;

/** 勾或取消第 index 本。第 0 顆是「全部」，單字本從第 1 顆起。 */
function tick(index: number): void {
  const checks = document.querySelectorAll<HTMLInputElement>('.book-filter-check');
  checks[index + 1]!.dispatchEvent(new Event('change', { bubbles: true }));
}

/** 目前勾著的本名。 */
const ticked = () =>
  [...document.querySelectorAll<HTMLElement>('.book-filter-item')]
    .filter((item) => item.querySelector<HTMLInputElement>('input')!.checked)
    .map((item) => item.querySelector('.book-filter-name')!.textContent);

let answer = true;
const confirmSpy = vi.fn(() => answer);

beforeEach(() => {
  answer = true;
  confirmSpy.mockClear();
  vi.stubGlobal('confirm', confirmSpy);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('什麼時候算「改了」', () => {
  it('選單開著時勾幾本都不動：不問、不存、不重開', () => {
    const { cells, restart } = mount(true);
    toggle().click();

    tick(1);

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(cells.has(KEY)).toBe(false);
    expect(restart).not.toHaveBeenCalled();
  });

  it('收起來時勾的跟打開前一樣，就什麼都不做', () => {
    const { cells, restart } = mount(true);
    toggle().click();
    tick(1);
    tick(1); // 勾掉又勾回來

    toggle().click();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(cells.has(KEY)).toBe(false);
    expect(restart).not.toHaveBeenCalled();
  });

  it('按 Esc 收起來也算', () => {
    const { restart } = mount(true);
    toggle().click();
    tick(1);

    toggle().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(restart).toHaveBeenCalledTimes(1);
  });
});

describe('有一輪會丟掉的那幾頁', () => {
  it('收起來時有變動先問一句，確定就寫回本機並重開', () => {
    const { picks, restart } = mount(true);
    toggle().click();
    tick(1); // 取消「工作用日文」

    toggle().click();

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(picks.read(BOOKS)).toEqual(['a']);
    expect(restart).toHaveBeenCalledTimes(1);
  });

  it('按取消：退回打開前的勾選，本機那一格不寫，也不重開', () => {
    answer = false;
    const { cells, restart } = mount(true);
    toggle().click();
    tick(1);

    toggle().click();

    expect(cells.has(KEY)).toBe(false);
    expect(restart).not.toHaveBeenCalled();
    // 再打開來看：取消掉的那一本又勾回來了。
    toggle().click();
    expect(ticked()).toContain('JLPT N2');
    expect(ticked()).toContain('工作用日文');
  });

  it('取消之後再改一次，比的仍是本機存的那一組', () => {
    answer = false;
    const { restart } = mount(true);
    toggle().click();
    tick(1);
    toggle().click();

    // 退回之後膠囊是全勾；再開再收、什麼都沒動，不該又問一次。
    toggle().click();
    toggle().click();

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(restart).not.toHaveBeenCalled();
  });
});

describe('開合要通知呼叫端（選單開著時不換頁，收起來才換）', () => {
  function mountWatching(ask: boolean) {
    const log: string[] = [];
    const cells = new Map<string, string>();
    const picks = createBookPicks(
      {
        getItem: (key) => cells.get(key) ?? null,
        setItem: (key, value) => void cells.set(key, value),
        removeItem: (key) => void cells.delete(key),
      },
      KEY,
    );
    const node = practiceBooks(BOOKS, picks, 'spelling.switchBooksConfirm', {
      ask,
      restart: () => log.push('restart'),
      onOpenChange: (open) => log.push(open ? 'open' : 'close'),
    });
    document.body.replaceChildren(node);
    return log;
  }

  it('打開報一次，沒改就收起來也報一次', () => {
    const log = mountWatching(true);

    toggle().click();
    toggle().click();

    expect(log).toEqual(['open', 'close']);
  });

  it('換了本並按確定：先重開，才報收起——呼叫端收到收起時，已經知道要不要丟掉等著的那一頁', () => {
    const log = mountWatching(true);
    toggle().click();
    tick(1);

    toggle().click();

    expect(log).toEqual(['open', 'restart', 'close']);
  });

  it('按取消：不重開，只報收起', () => {
    answer = false;
    const log = mountWatching(true);
    toggle().click();
    tick(1);

    toggle().click();

    expect(log).toEqual(['open', 'close']);
  });
});

describe('沒有一輪可丟的那一頁', () => {
  it('有變動就直接寫回本機並重開，不問', () => {
    const { picks, restart } = mount(false);
    toggle().click();
    tick(0); // 取消 JLPT N2

    toggle().click();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(picks.read(BOOKS)).toEqual(['b']);
    expect(restart).toHaveBeenCalledTimes(1);
  });
});
