import type { App } from '../app';
import { el } from './dom';
import { practiceSwitch } from './practice-switch';
import { practiceBooks, type BooksChange } from './practice-books';

/**
 * 問答每一頁頂上的那兩樣：標題列中間一顆單字本膠囊，底下一排分段切換（複習｜拼字｜問答）。
 *
 * 形狀照抄 `spelling-bar.ts`，理由也一樣，`change` 是 null 的意思也寫在那一支。
 * 膠囊改的是問答那一組（`app.quizBooks`），與拼字那一組分開、只存本機（`ADR-0021`）。
 *
 * 分段切換在答題途中也按得到，跳走時那一輪照樣封存，回來看得到成績
 * （封存的規則在 `quiz-home.ts`，不在這裡）。
 */
export function quizBar(app: App, change: BooksChange | null): DocumentFragment {
  const header = el('header', 'bar bar-centered');
  if (change !== null) {
    header.append(practiceBooks(app.data.books, app.quizBooks, 'quiz.switchBooksConfirm', change));
  }
  const top = document.createDocumentFragment();
  top.append(header, practiceSwitch(app, 'quiz'));
  return top;
}
