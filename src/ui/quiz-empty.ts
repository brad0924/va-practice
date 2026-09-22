import type { App } from '../app';
import { t, type Key } from '@core/i18n';
import { el, button } from './dom';
import type { BooksChange } from './practice-books';
import { quizBar } from './quiz-bar';

/**
 * 開不出一輪時整頁換成的說明，`reason` 是哪一種原因（`web-tab-bar/02`）。樣子比照拼字那一頁
 * （`spelling-empty.ts` 的 `noCardsView()`）。
 *
 * 原因有三種，都在 `quiz-home.ts` 判：挑到的本裡沒有寫了釋義的卡、整個 app 湊不出四個釋義
 * 又沒設金鑰、請 Gemini 補選項沒補成。原本那一句印在挑書頁上（票 04），挑書頁拿掉之後改成整頁。
 *
 * 這一頁沒有一輪可丟，因此膠囊改了不問（`books.ask` 由呼叫端給 false），直接用新的本重試。
 */
export function noCardsView(app: App, reason: Key, books: BooksChange): HTMLElement {
  const screen = el('div', 'screen');

  const main = el('main', 'card done');
  main.append(el('div', 'done-mark', '📭'), el('p', 'done-note', t(reason)));

  // 問答整條線都不做鍵盤操作。明寫成 null：留白會讓上一個畫面的處理器活到這一頁來。
  app.keyHandler = null;

  screen.append(quizBar(app, books), main);
  return screen;
}

/**
 * 一本單字本都沒有：整頁換成指路，比照拼字零本那一頁（`spelling-empty.ts` 的 `noBooksView()`）。
 * 標題列與分段切換照樣是同一組，同一個位置的東西才不會忽有忽無；標題列中間留空。
 */
export function noBooksView(app: App): HTMLElement {
  const screen = el('div', 'screen');

  const main = el('main', 'card done');
  main.append(
    el('div', 'done-mark', '📚'),
    el('h1', 'done-title', t('quiz.noBooksTitle')),
    el('p', 'done-note', t('quiz.noBooksNote')),
  );

  const footer = el('footer', 'actions', button('primary', t('books.goCreate'), () => app.showData()));

  app.keyHandler = null;
  screen.append(quizBar(app, null), main, footer);
  return screen;
}
