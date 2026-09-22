import type { App } from '../app';
import { isRoundOver, startRound, type Round } from '@core/lib/spelling';
import type { BooksChange } from './practice-books';
import { noBooksView, noCardsView } from './spelling-empty';
import { spellingSummaryView } from './spelling-summary';
import { spellingView } from './spelling-view';

/**
 * 拼字的入口，也是它幾頁之間的接線：答題（票 03）→ 成績（票 05）。
 * 開不出題時是一頁說明，一本單字本都沒有時是一頁指路。
 *
 * **進來該看哪一頁，規則在這裡**：上一輪還封存著就給成績頁，否則直接用標題列膠囊上的
 * 那幾本開一輪（`web-tab-bar/02` 決定 2、3）。原本中間還有一頁挑書頁，挑的事交給膠囊之後拿掉了。
 * `app.ts` 的 `showSpelling()` 只要呼叫這一支，不必自己判斷。
 *
 * 幾頁之間換頁**不經過 `app.ts`**：拼字是一座小島，島內的幾頁互相認得，島外只有一道門。
 * 換的手法是把自己那一棵 `.screen` 原地換掉（`replaceWith`），因此不必多包一層容器，
 * 每一頁仍然是 `#app` 的直接子節點，`.screen` 那條 `flex: 1 1 auto` 照樣撐得出高度，
 * 旁邊的導覽列也不會跟著被換掉。
 *
 * 一輪存在 `app.spellingRound`：畫面被 `root.replaceChildren()` 丟掉時沒有人通知它，
 * 記在這一頁裡的東西會跟著消失，而「中途跳去別的畫面，那一輪照樣封存」要求它活得比畫面久。
 */
export function spellingHome(app: App): HTMLElement {
  /** 標題列膠囊的選單開著沒有。開著時不換頁，見 `show()`。 */
  let menuOpen = false;
  /** 選單開著時本來要換上的那一頁，等收起來才建、才換。 */
  let waiting: (() => HTMLElement) | null = null;

  // 第一頁先建出來，之後每一次換頁都是把手上這一棵換掉。
  let current: HTMLElement =
    app.data.books.length === 0
      ? noBooksPage()
      : app.spellingRound === null
        ? roundPage()
        : summaryPage(app.spellingRound);

  /**
   * 換成 `build` 建出來的那一頁。
   *
   * **標題列膠囊的選單開著時先不換**，記下來等選單收起來再換（`web-tab-bar/02` 實作時維護者選定）：
   * 最後一題時間到，本來會整頁跳去成績頁，選單跟著被收掉、勾到一半的也一起作廢。
   * 收的是「怎麼建」而不是建好的那一頁：建頁會動 `app.spellingRound`，等真的要換時才建，
   * 收起時換了本、重開一輪的話，這一頁從頭到尾都不必出生。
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

  /**
   * 交給標題列膠囊的那一份。`ask` 是這一頁有沒有一輪會被丟掉。
   *
   * 換了本就用新的本重開，等著的那一頁一併丟掉——那一頁屬於被換掉的那一輪。
   * 沒換本（或按了取消）就把等著的那一頁換上去。膠囊保證收起時先叫 `restart` 再報收起。
   */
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
  // `app.spellingRound` 換成那一頁該有的樣子。封存與放掉只發生在這幾支裡，讀一次就數得完。

  /**
   * 用膠囊上的那幾本開一輪。進拼字、「再一輪」、在膠囊上換了本，三條路都走這一支。
   *
   * 每一次都重新讀一次本機存的那幾本、重新讀卡，不把上一輪的卡再洗一次——中途去卡片頁
   * 改過的東西，下一輪就吃得到。一題都出不了就給那一頁說明，不停在空的答題頁。
   */
  function roundPage(): HTMLElement {
    const round = openRound(app, app.spellingBooks.read(app.data.books));
    return isRoundOver(round) ? noCardsPage() : answerPage(round);
  }

  /**
   * 一本單字本都沒有。上一輪還封存著也不給成績頁，順手放掉它（`web-tab-bar/02` 實作時維護者選定）：
   * 本都刪光了，那份成績再擺著，之後建了新本進來才冒出來，只會讓人摸不著頭緒。
   */
  function noBooksPage(): HTMLElement {
    app.spellingRound = null;
    return noBooksView(app);
  }

  /** 出不了題：這時沒有一輪，上一輪也已經不要了（走到這裡的都是要開新的一輪）。 */
  function noCardsPage(): HTMLElement {
    app.spellingRound = null;
    return noCardsView(app, books(false));
  }

  function answerPage(round: Round): HTMLElement {
    // 開始答題的那一刻先清掉上一輪：新的一輪還沒有任何一題結算過，這時跳走就是白練一場，
    // 不該讓上一輪的成績冒充成這一輪的。
    app.spellingRound = null;
    return spellingView(
      app,
      round,
      // **每結算一題就封存一次**，不等這一輪結束（spec 決定 12）。練到第七題跳去卡片畫面，
      // 回拼字看到的就是那七題的成績。只在收工時封存的話，中途跳走等於全部白練。
      (progress) => {
        app.spellingRound = progress;
      },
      (done) => show(() => summaryPage(done)),
      books(true),
    );
  }

  function summaryPage(round: Round): HTMLElement {
    app.spellingRound = round;
    // 「再一輪」與膠囊換了本走同一支：前者用同一批重來（票 05 決定 8），後者用剛存好的新的一批。
    return spellingSummaryView(app, round, () => show(roundPage), books(true));
  }

  return current;
}

/**
 * 用挑到的那幾本開一輪。挑到的本一張卡都拿不出來時，回傳的一輪一開始就是結束的
 * （`isRoundOver()` 為真），由呼叫端決定要怎麼講那句話。
 *
 * 只有 `roundPage()` 叫它。原本放在挑書頁那支，挑書頁拿掉之後搬來這裡：
 * 開一輪歸入口這支管，問答那邊也是住在 `quiz-home.ts`（`web-tab-bar/03`）。
 *
 * **不借 `cardsInBooks()`。** 它住在 `storage.ts`，而拼字整條線一行都不 import 那支
 * （`ADR-0021`，票 03 的測試有守門）。這個過濾只有一行，抄比破例划算。
 */
function openRound(app: App, bookIds: readonly string[]): Round {
  const wanted = new Set(bookIds);
  return startRound(
    app.data.cards.filter((card) => wanted.has(card.bookId)),
    app.random,
  );
}
