import { t, type Key } from '@core/i18n';
import type { BookPicks } from '@core/lib/spelling-books';
import type { Book } from '@core/lib/types';
import { bookFilter } from './book-filter';

/**
 * 換了單字本之後這一頁要怎麼辦，由擺膠囊的那一頁遞進來。
 *
 * - `ask`：這一頁有沒有一輪會被丟掉。答題頁與成績頁有，改了先問一句；
 *   出不了題那一頁本來就沒有一輪，改了直接重試（`web-tab-bar/02`）。
 * - `restart`：新的勾選已經寫回本機之後才叫，用新的本重開一輪。
 * - `onOpenChange`：選單開了或收了。選單開著時，時間到也不跳去別頁，等收起來才跳
 *   （`web-tab-bar/02` 實作時維護者選定），擋跳頁的是呼叫端，這裡只負責報。
 *   **收起時先處理換本、再報收起**：換了本並確定的話 `restart` 先叫，呼叫端收到收起時
 *   就知道等著的那一頁該丟掉，不會先跳過去又被重開蓋掉。
 */
export interface BooksChange {
  ask: boolean;
  restart(): void;
  onOpenChange?(open: boolean): void;
}

/**
 * 拼字與問答標題列中間那顆單字本膠囊（`web-tab-bar/02`）。兩邊同一套規則，因此收成一支，
 * 各傳自己那一格（`app.spellingBooks`、`app.quizBooks`）與自己那一句問句。
 *
 * **選單收起來那一下才算數**（決定 5）。在選單裡勾幾本都只記在手上，收起來時勾的跟打開前
 * 一樣就什麼都不做。有變動時先問一句（決定 6），按確定才寫回本機並重開；按取消就把膠囊
 * 換成一顆新的、勾選照本機那一格——`bookFilter` 自己留著一份勾選副本，不重建就退不回去。
 *
 * 與複習那一顆不同：複習範圍每勾一下就存（佇列跟著重建），這裡等收起來才存，
 * 因為這裡的改動會丟掉一輪，得先問過。
 */
export function practiceBooks(
  books: readonly Book[],
  picks: BookPicks,
  question: Key,
  change: BooksChange,
): HTMLElement {
  // 比對的基準是本機那一格，不是上一次收起來時的樣子：取消之後那一格沒動，基準也就沒動。
  const saved = picks.read(books);
  let chosen = saved;
  let pill = build();

  function build(): HTMLElement {
    return bookFilter({
      books,
      selected: saved,
      variant: 'pill',
      onChange: (ids) => {
        chosen = ids;
      },
      onOpenChange: (open) => {
        if (!open) settle();
        change.onOpenChange?.(open);
      },
    });
  }

  function settle(): void {
    // `bookFilter` 與 `read()` 都照 `books` 的順序排，比字串就比得出是不是同一組。
    if (chosen.join() === saved.join()) return;
    if (change.ask && !confirm(t(question))) {
      chosen = saved;
      const fresh = build();
      pill.replaceWith(fresh);
      pill = fresh;
      return;
    }
    picks.write(chosen);
    change.restart();
  }

  return pill;
}
