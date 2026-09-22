import type { App } from '../app';
import { t, type Key } from '@core/i18n';
import { acceptFakes, askFakes } from '@core/lib/gemini-fakes';
import { cardsNeedingFakes, isRoundOver, startRound, type FakeMeanings, type Round } from '@core/lib/quiz';
import type { Card } from '@core/lib/types';
import { el } from './dom';
import type { BooksChange } from './practice-books';
import { quizBar } from './quiz-bar';
import { noBooksView, noCardsView } from './quiz-books';
import { quizSummaryView } from './quiz-summary';
import { quizView } from './quiz-view';

/**
 * 問答的入口，也是它幾頁之間的接線：答題 → 成績。開不出題時是一頁說明，一本單字本都沒有時
 * 是一頁指路。釋義湊不到四個、要等 Gemini 補假釋義時，答題頁之前還有一頁「正在準備」（票 06）。
 * 形狀照抄 `spelling-home.ts`，幾頁之間換頁同樣**不經過 `app.ts`**，
 * 換的手法同樣是把自己那一棵 `.screen` 原地換掉（`replaceWith`）。
 *
 * **進來該看哪一頁，規則在這裡**：上一輪還封存著就給成績頁（spec 實作決定五），否則直接用
 * 標題列膠囊上的那幾本開一輪（`web-tab-bar/02` 決定 2、3）。原本中間還有一頁挑書頁，已經拿掉。
 *
 * 一輪存在 `app.quizRound`，與拼字那一格（`app.spellingRound`）分開：兩種練法各自封存，
 * 來回切換時兩邊的上一輪都還在（spec 實作決定五）。
 */
export function quizHome(app: App): HTMLElement {
  /** 標題列膠囊的選單開著沒有。開著時不換頁，見 `show()`。 */
  let menuOpen = false;
  /** 選單開著時本來要換上的那一頁，等收起來才建、才換。 */
  let waiting: (() => HTMLElement) | null = null;

  let current: HTMLElement =
    app.data.books.length === 0
      ? noBooksPage()
      : app.quizRound === null
        ? roundPage()
        : summaryPage(app.quizRound);

  /**
   * 換成 `build` 建出來的那一頁。選單開著時先不換，等收起來再換——最後一題時間到、
   * Gemini 的回覆到了，都不會把開著的選單連同勾到一半的一起收掉。
   * 理由與做法同 `spelling-home.ts` 的 `show()`。
   */
  function show(build: () => HTMLElement): void {
    if (menuOpen) {
      waiting = build;
      return;
    }
    const next = build();
    // 還沒掛上文件時 `replaceWith()` 什麼都不做，因此仍然要換掉手上的參照。
    current.replaceWith(next);
    current = next;
  }

  /** 交給標題列膠囊的那一份，與 `spelling-home.ts` 的 `books()` 同一套。 */
  function books(ask: boolean): BooksChange {
    return {
      ask,
      restart: () => {
        menuOpen = false;
        waiting = null;
        show(roundPage);
      },
      onOpenChange: (open) => {
        menuOpen = open;
        if (open || waiting === null) return;
        const build = waiting;
        waiting = null;
        show(build);
      },
    };
  }

  // 底下幾支的名字一律 `-Page` 結尾，因為它們**不只是取一頁回來**：每一支都順手把
  // `app.quizRound` 換成那一頁該有的樣子，與 `spelling-home.ts` 同一個規矩。

  /** 一本單字本都沒有。上一輪還封存著也放掉，理由同 `spelling-home.ts` 的 `noBooksPage()`。 */
  function noBooksPage(): HTMLElement {
    app.quizRound = null;
    return noBooksView(app);
  }

  /**
   * 開不出一輪時的那一頁說明，`reason` 是哪一種原因。
   *
   * 這時沒有一輪，上一輪也已經不要了——走到這裡的都是要開新的一輪。膠囊在這一頁改了不問，
   * 直接重試。
   */
  function noCardsPage(reason: Key): HTMLElement {
    app.quizRound = null;
    return noCardsView(app, reason, books(false));
  }

  /**
   * 用膠囊上的那幾本開一輪，開得出來就給答題頁，一題都出不了就給那一頁說明。
   * 進問答、成績頁的「再一輪」、在膠囊上換了本，三條路走的是同一段（spec 實作決定五）——
   * 各抄一份的話，改了出題資格只有一邊會跟著動。
   *
   * 每一次都重新讀本機存的那幾本與 `app.data.cards`，不把上一輪的卡再洗一次——中途去卡片頁改過的東西，
   * 下一輪就吃得到。**只有出題的卡限挑到的那幾本**，干擾照樣從整個 app 抽（spec 實作決定三）。
   * 過濾只有一行，不借 `storage.ts` 的 `cardsInBooks()`，理由同 `spelling-books.ts` 的 `openRound()`。
   *
   * 整個 app 湊不到四個不同的釋義時，先請 Gemini 補假釋義（票 06）。夠四個的時候
   * 走的仍是原本那一行，一個請求都不發。沒設金鑰就直接給說明頁。
   */
  function roundPage(): HTMLElement {
    const all = app.data.cards;
    const wanted = new Set(app.quizBooks.read(app.data.books));
    const picked = all.filter((card) => wanted.has(card.bookId));

    const needing = cardsNeedingFakes(picked, all);
    if (needing.length === 0) {
      const round = startRound(picked, all, app.random);
      return isRoundOver(round) ? noCardsPage('quiz.noCardsNote') : answerPage(round);
    }

    const key = app.gemini.read();
    if (key === null) return noCardsPage('quiz.noKeyNote');

    const preparing = preparingPage();
    void fakesFor(key, needing).then((fakes) => {
      // 等的這段時間使用者可能已經跳去別的畫面，或在膠囊上換了本。那時這一頁已經不在文件裡，
      // 回來的結果直接丟掉：換頁會搶走鍵盤，也會蓋掉別人的 `app.quizRound`。
      if (!preparing.isConnected) return;
      show(() => {
        const round = fakes === null ? null : startRound(picked, all, app.random, fakes);
        return round === null || isRoundOver(round) ? noCardsPage('quiz.fakesFailedNote') : answerPage(round);
      });
    });
    return preparing;
  }

  /**
   * 向 Gemini 要這幾張卡的假釋義，一輪只問這一次。任何一種失敗——離線、逾時、額度用完、
   * 回覆過不了 `acceptFakes()`——一律回 null，畫面給說明頁（票 06）。
   */
  async function fakesFor(key: string, needing: readonly Card[]): Promise<FakeMeanings | null> {
    try {
      // bind 不可省：fetch 被拆下來單獨呼叫時瀏覽器會丟 Illegal invocation。
      return acceptFakes(needing, await askFakes(key, needing, fetch.bind(window)));
    } catch {
      return null;
    }
  }

  /**
   * 等 Gemini 回覆的那一頁：標題列與分段切換加一張置中的說明卡，樣子比照拼字零本那一頁。
   * 這時還沒有一輪可丟，膠囊改了不問，直接用新的本重來；等到一半的那個回覆因為這一頁已經
   * 不在文件裡，回來就被丟掉（見 `roundPage()`）。
   *
   * **碼表還沒開始跑**：答題頁要等回覆到了才建出來，碼表跟著它才開始。
   * 同時放掉上一輪與鍵盤，理由與 `answerPage()` 開頭那一行相同——這時已經是新的一輪了。
   */
  function preparingPage(): HTMLElement {
    app.quizRound = null;
    const screen = el('div', 'screen');
    const main = el('main', 'card done', el('div', 'done-mark', '⏳'), el('p', 'done-note', t('quiz.preparing')));

    app.keyHandler = null;
    screen.append(quizBar(app, books(false)), main);
    return screen;
  }

  function answerPage(round: Round): HTMLElement {
    // 開始答題的那一刻先清掉上一輪：新的一輪還沒有任何一題結算過，這時跳走就是白練一場，
    // 不該讓上一輪的成績冒充成這一輪的。
    app.quizRound = null;
    return quizView(
      app,
      round,
      // **每結算一題就封存一次**，不等這一輪結束。練到第七題跳去卡片畫面，
      // 回問答看到的就是那七題的成績。
      (progress) => {
        app.quizRound = progress;
      },
      (done) => show(() => summaryPage(done)),
      books(true),
    );
  }

  function summaryPage(round: Round): HTMLElement {
    app.quizRound = round;
    return quizSummaryView(
      app,
      round,
      // 「再一輪」用同一批單字本重來（spec 使用者故事 33），膠囊換了本用剛存好的新的一批，
      // 兩條都重新讀一次本機存的那幾本，被刪掉的本在那裡就濾掉了。
      () => show(roundPage),
      books(true),
    );
  }

  return current;
}
