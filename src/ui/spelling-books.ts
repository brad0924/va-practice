import type { App } from '../app';
import { t } from '@core/i18n';
import { startRound, type Round } from '@core/lib/spelling';
import { el, button } from './dom';
import type { BooksChange } from './practice-books';
import { spellingBar } from './spelling-bar';

/**
 * 用挑到的那幾本開一輪。挑到的本一張卡都拿不出來時，回傳的一輪一開始就是結束的
 * （`isRoundOver()` 為真），由呼叫端決定要怎麼講那句話。
 *
 * 進拼字、按「再一輪」、在標題列換了單字本，三條路都走這一段——各抄一份的話，
 * 改了出題資格只有一邊會跟著動。
 *
 * **不借 `cardsInBooks()`。** 它住在 `storage.ts`，而拼字整條線一行都不 import 那支
 * （`ADR-0021`，票 03 的測試有守門）。這個過濾只有一行，抄比破例划算。
 */
export function openRound(app: App, bookIds: readonly string[]): Round {
  const wanted = new Set(bookIds);
  return startRound(
    app.data.cards.filter((card) => wanted.has(card.bookId)),
    app.random,
  );
}

/**
 * 標題列膠囊上的那幾本一題都出不了（本身是空的，或全是有漢字卻沒標讀音的卡）：
 * 整頁換成那一句說明，人直接在膠囊上換本（`web-tab-bar/02`）。
 *
 * 原本那一句印在挑書頁上（票 04 決定 8），挑書頁拿掉之後改成整頁。這一頁沒有一輪可丟，
 * 因此膠囊改了不問（`books.ask` 由呼叫端給 false），直接用新的本重試。
 * 至少要勾一本由 `bookFilter` 鎖最後一本守著。
 */
export function noCardsView(app: App, books: BooksChange): HTMLElement {
  const screen = el('div', 'screen');

  const main = el('main', 'card done');
  main.append(el('div', 'done-mark', '📭'), el('p', 'done-note', t('spelling.noCards')));

  // 這一頁沒有快捷鍵。明寫成 null 而不是留白：留白會讓上一個畫面的處理器活到這一頁來。
  // 收下拉的 Esc 由 `bookFilter` 自己處理，不經過這裡。
  app.keyHandler = null;

  screen.append(spellingBar(app, books), main);
  return screen;
}

/**
 * 一本單字本都沒有：整頁換成指路（票 04 決定 9）。
 * 形狀比照 `review-view.ts` 的 `noBooksView()`，只有那一句話與去處不同。
 */
export function noBooksView(app: App): HTMLElement {
  const screen = el('div', 'screen');

  // 與其他幾頁同一條標題列與分段切換：複習畫面的分段切換在零本時也按得到「拼字」，
  // 進來看到的這一頁若少了那一排，同一個位置的東西就會忽有忽無。
  // 標題列中間留空，理由見 `spelling-bar.ts`。
  const header = spellingBar(app, null);

  const main = el('main', 'card done');
  main.append(
    el('div', 'done-mark', '📚'),
    el('h1', 'done-title', t('spelling.noBooksTitle')),
    el('p', 'done-note', t('spelling.noBooksNote')),
  );

  const footer = el('footer', 'actions');
  footer.append(button('primary', t('books.goCreate'), () => app.showData()));

  app.keyHandler = null;
  screen.append(header, main, footer);
  return screen;
}
