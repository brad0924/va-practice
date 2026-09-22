# 03: 票 02 留下的兩處名字與說明跟上內容

Status: done
Type: enhancement

## 為什麼有這張票

票 02 把拼字與問答的挑書頁拿掉，挑本改在標題列的單字本膠囊上。行為都對了，但有兩個地方的**名字或說明**還停在票 02 之前。app 不會因此出錯，使用者也看不到；受影響的是下一個讀程式的人。兩件都是票 02 收尾時 `/code-review` 的 Standards 那一邊提出來的，當時判定超出票 02 的範圍，維護者 2026-09-22 選擇另開這張。

## 第一件：`spelling-books.ts`、`quiz-books.ts` 的檔名與內容對不上

票 02 之前，這兩支就是挑書頁（`spellingBooksView()`、`quizBooksView()`）。挑書頁拿掉之後，裡面剩的是：

- `src/ui/spelling-books.ts`：`openRound()`（用膠囊上的本開一輪）、`noCardsView()`（出不了題那一頁）、`noBooksView()`（還沒有單字本那一頁）。
- `src/ui/quiz-books.ts`：`noCardsView()`、`noBooksView()`。

看到檔名會以為是「挑單字本的那一頁」，實際上找不到那一頁。

引用它們的地方：

- `src/ui/spelling-home.ts` 第 4 行、`src/ui/quiz-home.ts` 第 9 行的 import。
- `src/ui/spelling-home.test.ts` 的 `ADR-0021` 守門測試（`describe.each` 那兩行名單），列著 `'spelling-books'`、`'quiz-books'`。改名的話這份名單要一起改，否則守門會少看一支。

## 第二件：`book-filter.ts` 檔頭說明沒提到拼字與問答

`src/ui/book-filter.ts` 是那顆膠囊元件本身。檔頭寫著：

> 單字本範圍的開關，三組範圍都用這顆。……選了什麼由呼叫端存回 AppData

對複習、列表、統計三處是對的。票 02 之後拼字與問答也用它（經過 `src/ui/practice-books.ts`），而那兩處：

- 存的是這台裝置自己那一格（`app.spellingBooks`、`app.quizBooks`），不進 `AppData`、不隨備份走（`ADR-0021`）。
- 拼字與問答挑的本**不是「範圍」**——`CONTEXT.md` 把「拼字範圍」「問答範圍」列為避用詞，「範圍」專指那三組跟著備份走的選擇。檔頭第一句因此不能只改成「五處都用」。
- 收起選單時才比對、按取消會把膠囊整顆換掉重建（`practice-books.ts` 的 `settle()`）。這與檔頭「副本不會走散」的前提不衝突，但讀檔頭的人不會知道有這種用法。

## 待決

1. **第一件怎麼處理**：
   - 甲：兩支改名（名字待定，例如講「說明頁」的），連同 import 與守門測試名單一起改。
   - 乙：檔名不動，只在兩支的檔頭補一句「挑書頁在票 02 拿掉了，名字沿用」。
2. **第二件**只補檔頭說明，不動程式——除非維護者另有想法。

**維護者 2026-09-22 選定：甲，而且多走一步。** 實作時發現 `openRound()` 不是說明頁，而且只有 `spelling-home.ts` 用它；問答那邊開一輪本來就住在 `quiz-home.ts`。因此：

- `openRound()` 併進 `spelling-home.ts` 的 `roundPage()`（收尾審查後維護者選定，與問答 `quiz-home.ts` 同一種寫法）。兩邊分法一致：`*-home.ts` 管開一輪，另一支只放兩張說明頁。
- 兩支改名為 `src/ui/spelling-empty.ts`、`src/ui/quiz-empty.ts`（講「沒東西可練」的那一頁）。
- `core/lib/spelling-books.ts`（存挑了哪幾本）名字沒問題，不動。

## 驗收

- [x] 第一件照待決 1 選定的做法完成；選甲的話，`spelling-home.test.ts` 的守門名單跟著改，而且守門測試仍然涵蓋改名後的兩支。
- [x] `book-filter.ts` 檔頭說得出拼字與問答也用這顆、存在本機那一格、不叫「範圍」，並指到 `practice-books.ts`。
- [x] 程式行為不變：`npm test` 與 `npm run typecheck` 全過，沒有改到任何測試的斷言內容（改名造成的 import 路徑除外）。

## 出處

- 票 02（`02-practice-header-book-pill.md`）與它的實作 commit `2b1c0ba`。
- 票 02 收尾時 `/code-review` 的 Standards 報告：第 2 條（名字不符內容）、第 4 條（`bookFilter` 檔頭沒更新）。
