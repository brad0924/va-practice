import type { App } from '../app';
import { el } from './dom';
import { practiceSwitch } from './practice-switch';
import { practiceBooks, type BooksChange } from './practice-books';

/**
 * 拼字每一頁頂上的那兩樣：標題列中間一顆單字本膠囊，底下一排分段切換（複習｜拼字｜問答）。
 *
 * 標題列中間原本印「拼字」，與分段切換上那一段重複，換成膠囊（`web-tab-bar/02` 決定 1）。
 * 膠囊改的是拼字那一組（`app.spellingBooks`），只存本機（`ADR-0021`）。換了之後這一頁要怎麼辦
 * 由呼叫端從 `change` 遞進來，規則住在 `practice-books.ts`。
 *
 * `change` 是 null 表示一本單字本都沒有：膠囊打開是空的，只是一顆按不出東西的鈕，
 * 因此中間留空（實作時維護者選定），與複習畫面零本那一頁不放膠囊同一個理由。
 *
 * 抽成一支而不是各頁自己拼，是因為答題、成績、出不了題、零本幾個地方要的是**同一組**。
 * 問答那幾頁同樣共用一支（`quiz-bar.ts`）。
 *
 * 回傳 `DocumentFragment` 而不是一個元素：兩樣都得是 `.screen` 的直接子節點——
 * 手機橫著拿時切兩欄那一條（`styles.css` 的 `max-height` 那一段）靠 `.screen > .bar`
 * 與 `.screen > .practice-switch` 讓它們橫跨上方。每一頁拿到之後都是直接 `screen.append()`。
 *
 * 分段切換在答題途中也按得到，跳走時那一輪照樣封存，回來看得到成績
 * （封存的規則在 `spelling-home.ts`，不在這裡）。
 */
export function spellingBar(app: App, change: BooksChange | null): DocumentFragment {
  const header = el('header', 'bar bar-centered');
  if (change !== null) {
    header.append(practiceBooks(app.data.books, app.spellingBooks, 'spelling.switchBooksConfirm', change));
  }
  const top = document.createDocumentFragment();
  top.append(header, practiceSwitch(app, 'spelling'));
  return top;
}
