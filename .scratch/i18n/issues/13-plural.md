# 13 — 查表學會單複數，英文才寫得出「1 個」跟「2 個」

Status: needs-triage
Type: enhancement

## 問題

英文的名詞分單數複數：1 張卡是 `1 card`，2 張是 `2 cards`。而 `t()`（`core/i18n/index.ts`）只做一件事——把 `{count}` 換成數字，不會順手改後面那個字。

票 `06` 當時的處理是**閃過去**：英文那份帶數量的字串一律改寫成「名詞在前、數字在後」，寫 `Cards: 12` 而不是 `12 cards`，單數複數就永遠不會被看見。那條規矩寫在 `core/i18n/en.ts` 檔頭第 24 行，決定在票 `06` 第 98 行。

規矩守得很徹底，代價是**英文讀起來不像句子，像儀表板的欄位名**。中文與日文沒有這個問題，所以只有英文那一份被扭成這樣。

## 這條規矩現在管著哪幾條

英文那份帶數量的全部（`core/i18n/en.ts`）：

| key | 現在寫的 | 拿掉規矩之後想寫的 |
| --- | --- | --- |
| `books.cardCount` | `Cards: {count}` | `{count} cards` |
| `books.imported` | `Imported: {count}` | `Imported {count} entries` |
| `books.skippedHeading` | `...were skipped ({count}):` | `{count} entries ... were skipped:` |
| `books.deleteConfirm` | `The cards it holds ({count})` | `the {count} cards it holds` |
| `list.countAll` | `Cards: {total}` | `{total} cards` |
| `list.countMatched` | `Cards: {matched} of {total}` | `{matched} of {total} cards` |
| `stats.modalTitle` | `{title} ({count})` | `{title}, {count} cards` |
| `reminder.body` | `Due today: {count}` | `{count} cards due today` |
| `spelling.settled*` | `Correct · Points: {points}` | `Correct · {points} points` |

三條不受影響，列出來免得被誤稽核：

- `filter.bookCount`（`{count} selected`）與 `review.remaining`（`{count} left`）數字已經在前面了，後面接的不是名詞，本來就沒有單複數問題。
- `gemini.timeout`（`No reply after waiting more than {seconds} seconds`）是全檔唯一「數字＋複數名詞」的寫法。它不是破例：`TIMEOUT_MS` 是寫死的 `10_000`，那個數字永遠是 10，`1 seconds` 不可能發生。

## 已定的方向

維護者選定：**讓翻譯檔支援單複數**，而不是繼續閃。

觸發的場合是拼字票 `spelling-practice/07`。那三條 `spelling.settled*` 一度被改成 `Correct · {points} points`，提交後才發現違反上面那條規矩——一題的分數是 0 到 10 而 `points()` 的下限就是 1 分，`1 points` 是真的會出現，不是理論上的。已經退回 `Correct · Points: {points}`，等這張票做完再一起改。

## 決定（2026-11-05，維護者逐題確認）

1. **機制：句子裡寫簡短語法。** `t()` 認得 `{參數|單數|複數}`，例如 `{count} {count|card|cards}`。參數值等於 1 取單數，其他值取複數。由哪個參數決定寫在語法裡，所以 `list.countMatched` 可以看 `total`。不裝套件，不用 `Intl.PluralRules`。
2. **中文與日文：維持字串，型別不動。** `const en: typeof zhHant` 與 `const ja: typeof zhHant` 照舊，漏譯守門不變。中文與日文的畫面文字一字不變。語法寫錯時編譯抓不到，由一支掃描翻譯檔的測試負責。
3. **英文：14 條全改成自然語序**，新句見下表。票面那張表只算九條，也沒有 `quiz.settled*`，以下表為準。
4. **零：不另外支援。** 0 走複數，顯示 `0 cards`、`Wrong · 0 points`。`reminder.body` 與 `stats.modalTitle` 在程式裡碰不到 0；`books.skippedHeading` 只在有跳過時才顯示。

| key | 新句 |
| --- | --- |
| `books.cardCount` | `{count} {count\|card\|cards}` |
| `list.countAll` | `{total} {total\|card\|cards}` |
| `list.countMatched` | `{matched} of {total} {total\|card\|cards}` |
| `books.imported` | `Imported {count} {count\|card\|cards}` |
| `books.skippedHeading` | `{count} {count\|entry already exists and was\|entries already exist and were} skipped:` |
| `books.deleteConfirm` | `Delete "{name}"? {count} {count\|card\|cards} and {count\|its\|their} review progress are deleted as well, and this cannot be undone.` |
| `stats.modalTitle` | `{title}, {count} {count\|card\|cards}` |
| `reminder.body` | `{count} {count\|card\|cards} due today` |
| `spelling.settledCorrect`、`quiz.settledCorrect` | `Correct · {points} {points\|point\|points}` |
| `spelling.settledWrong`、`quiz.settledWrong` | `Wrong · {points} {points\|point\|points}` |
| `spelling.settledTimeout`、`quiz.settledTimeout` | `Time's up · {points} {points\|point\|points}` |

`books.imported` 寫 `cards` 而不是票面的 `entries`：中文「張」、日文「枚」算的都是卡片張數。

## 驗收

**機制**

- [x] `t()` 處理 `{參數|單數|複數}`：值為 1 取單數，值為 0、2、10 取複數。
- [x] 同一句可以有多段語法，也可以和一般佔位符並用（`books.deleteConfirm` 同時有 `{name}`、`{count}` 與兩段語法）。
- [x] 不含語法的字串，輸出與改動前相同。
- [x] 沒有新增套件，也沒有用到 `Intl`：`package.json`、`mobile/package.json` 與兩份 lockfile 沒有改動，`core/i18n/` 裡搜尋不到 `Intl.`。

**文案**

- [x] 上表 14 條英文字串，測試逐條比對數量 1、2 的完整句子。碰得到 0 的條目也比對 0。
- [x] `reminder.body` 經過 `planReminders()` 產生的通知內文，英文 1 張是 `1 card due today`，2 張是 `2 cards due today`。

**守門**

- [x] 暫時從 `en.ts` 和 `ja.ts` 各拿掉一條，`npm run typecheck` 失敗並貼出結果。還原後 `git diff` 裡沒有這個改動。
- [x] 新測試掃描三份翻譯檔：每段語法都是「參數、單數、複數」三段，而且參數是同一句 `{參數}` 佔位符用到的名字。中文與日文不含這個語法。這支測試要先親眼看過它會紅。
- [x] `git diff` 顯示 `zh-Hant.ts`、`ja.ts` 的字串值沒有改動。
- [x] `filter.bookCount`、`review.remaining`、`gemini.timeout` 三條的值沒有改動。

**說明文件**

- [x] `ADR-0013` 記下這個語法、為什麼不用 `Intl.PluralRules`，以及守門為什麼不變。
- [x] `en.ts` 檔頭第 23–24 行的閃避規矩換成新寫法。第 264–268 行和第 68 行講到舊規矩的註解跟著改。全 repo（不含 `.scratch/`）搜尋不到互相矛盾的說明。
- [x] `t()` 的 docblock 寫上這個語法。

**不退步**

- [x] 根目錄 `npm run typecheck` 與 `npm test`、`mobile/` 的 `npm run typecheck` 與 `npm test` 都通過。通過數不少於動工前（2026-11-05，`a6b8e1b`）：根目錄 972 條（45 檔）、`mobile/` 531 條（21 組）。有測試因這次改動需要調整時，在 Comments 說明原因。

**iPhone 實機（維護者親自驗，收工時補上，理由見 Comments）**

- [ ] App 語言切成英文，打開單字本清單，有 1 張卡的單字本顯示 `1 card`，有 2 張以上的顯示 `N cards`。
- [ ] 卡片列表頂上的張數是 `N cards`；用搜尋篩選後是 `M of N cards`。
- [ ] 開啟每日提醒，提醒時間設在幾分鐘後，鎖定畫面的通知內文是 `N card(s) due today` 的正確單複數。
- [ ] 語言切回繁體中文或日文，同樣的地方文字跟以前一樣（例如 `2 張`、`2枚`）。

## Comments

由 `spelling-practice/07` 收工時衍生，見那張票的〈翻譯校對：改了兩條，留了兩條〉一節。

### 收工紀錄（2026-11-05）

**決定**：見上方〈決定〉。維護者逐題確認，文案照表，0 照複數顯示。

**實際結果**

- 測試先行：新測試在實作前 44 條紅，實作後全綠。
- 根目錄 typecheck 通過，測試 972 → 1022 條（多的 50 條都是新測試）。`mobile/` typecheck 通過，測試 531 → 531 條。**沒有既有測試需要調整**：既有測試沒有寫死這 14 條的英文舊句。
- 漏譯守門：暫時從 `en.ts`、`ja.ts` 各刪掉 `toast.close`，根目錄與 `mobile/` 的 typecheck 都以 exit 2 失敗，各報兩條 `TS2741: Property ''toast.close'' is missing`（`core/i18n/en.ts(30,7)`、`core/i18n/ja.ts(21,7)`）。還原後 SHA-256 與刪除前相同，`git diff` 裡沒有這個改動。
- 掃描測試親眼看過紅：語法少一段（`{count|card}`）、參數打錯（`{totl|card|cards}`）算同一支紅；`ja.ts` 放進語法，日文那支紅；分支夾大括號，大括號那支紅。

**與票面不符的地方**

- 票面寫九條，實際 14 條：票把 `spelling.settled*` 算成一條，也漏了 `quiz.settled*`。
- `books.imported` 寫 `cards`，不是票面的 `entries`。
- `books.skippedHeading` 和 `books.deleteConfirm` 除了名詞，動詞與 `its`／`their` 也要變，票面的新句沒有處理到。
- 票面舉例的 `No cards due today` 不會發生：`planReminders()` 不排 0 張的日子。
- `en.ts` 第 68 行（`filter.bookCount` 上方）的註解也講到舊規矩，一併改了；字串沒動。

**順帶的行為改變**

`t()` 從「逐一 `replaceAll`」改成「整句掃一趟」。這是語法需要的：不然名字叫 `{count|a|b}` 的單字本會被當成語法。附帶效果是使用者文字裡的 `$&` 不再被 `replaceAll` 當成特殊符號。兩者都有測試。

**為什麼補了 iPhone 實機驗收**

沒有用 `Intl`，所以票上擔心的那一點不存在。但 `t()` 改用正規表示式代換，手機上每條帶參數的字串都會經過它。`mobile/` 的 jest 跑在 Node 上，`hermesc` 只確認得了這段能編譯（`hermesc -exec` 回覆不支援執行），所以它還沒在 iPhone 的 Hermes 上真正跑過。這是標準語法，出問題的機率低，但只有實機證明得了。鎖定畫面的通知內文也一併看一次。

**沒處理的**

- `graphify-out/`（未進版控的產物）裡還留著舊規矩的摘要。那不是這張票產生的，沒有動，也沒有進 commit。
- 寫驗收頁時發現：手機的 `setLang()`（`mobile/lib/app-context.tsx`）只重畫畫面，不重排已登記的提醒。切語言後，已排好的通知仍是舊語言，要等下一次資料變動或改提醒時間才更新。這是既有行為，不是這張票造成的，沒有改。要不要處理由維護者決定。
