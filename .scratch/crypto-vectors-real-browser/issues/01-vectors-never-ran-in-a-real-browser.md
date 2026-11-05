# 01 — 標答表從來沒有在真的瀏覽器裡跑過

Status: done
Type: enhancement

決策背景見 `core/lib/cloud-crypto-vectors.ts` 的檔頭那張表、`vite.config.ts` 的
`environment: 'node'`，以及 `.scratch/rn-rewrite/issues/05-crypto-golden-vectors.md`。

> **範圍縮小（2026-11-05）。** 票 `rn-rewrite 21` 已刪掉 Capacitor 版，WKWebView 那一格跟著消失。
> 維護者決定留下這張票，**只驗網頁版**。

## 為什麼有這張票

**標答表現在插了三個插座，只有手機那個是真的通到牆上。**

`cloud-crypto-vectors.ts` 的檔頭列了三個地方會跑這張表。把它跟「使用者手上真正在跑的
那份加解密」擺在一起看，缺口就出來了：

| 使用者實際在用的 | 他手上真正跑的加解密 | 現在誰在驗 | 是同一份嗎 |
| --- | --- | --- | --- |
| 電腦上的網頁版 | 瀏覽器的 `crypto.subtle` | `test.yml` 的 vitest | **不是**，跑的是 Node 內建那份 |
| React Native 版 | `react-native-quick-crypto` | `mobile-crypto.yml` 開 iOS 模擬器 | **是** |

`vite.config.ts` 寫的是 `environment: 'node'`。所以 repo 根與 `mobile/` 這兩趟測試，
跑的都是 Node 的 webcrypto，不是任何一個使用者身上的實作。

## 先講它不是什麼

**這不是一個已知的錯，是一個沒被量過的假設。**

Node 的 webcrypto 與瀏覽器的 `crypto.subtle` 實作的是同一份 W3C WebCrypto 規格，
而這條路上用到的 PBKDF2 與 AES-GCM 是那份規格裡定得最死的部分。兩邊對不上的機率不高。

寫在最前面是為了不要把它當成緊急事故——現在沒有任何徵狀指向這裡。

## 這不是票 05 的疏忽

票 `05` 問的是「React Native 那一半對不對得上網頁版」，**網頁版被當成標準答案**。
標準答案本身用什麼實作跑出來的，那張票沒有理由去問。

現在會問，是因為 `.scratch/rn-rewrite/issues/13` triage 時攤開了三個環境的覆蓋率，
才看到網頁版那一格自己也是空的。

## 萬一真的對不上

徵狀與票 `05` 防的那件事一模一樣：**存的時候一切正常，
某天想還原才發現打不開**，那時資料已經沒了。

## 要做什麼

讓那張標答表在**真的瀏覽器**裡也跑一遍，跟現有那兩趟並列，不取代任何一趟。

`checkAllVectors()` 已經是一支不綁執行環境的函式（`cloud-crypto-vectors.ts` 檔頭
明寫「它不屬於任何一個執行環境」），所以缺的只是一個會在真瀏覽器裡呼叫它的地方。

## 這張票不做的事

- **不改 `core/lib/cloud-crypto.ts`。** 票 `05` 那條規矩照舊：網頁版是標準答案。
- **不改標答表的內容。** 換測試暱稱是 `.scratch/rn-rewrite/issues/14`。
- **不動 `mobile-crypto.yml`。** 那支是手機那一環，與這張票並列，不互相取代。
- **不拿掉現在那兩趟 Node 上的測試。** 它們守的是「標答表不准漂」，那件事仍然要守。

## 待決

- **在哪個瀏覽器裡跑。** 只跑一顆無頭引擎，還是多跑幾顆。
- **用什麼工具。** 這個 repo 現在一支瀏覽器測試工具都沒有，引進哪一套要先拍板。
- **跑在哪一支流程裡。** 併進 `test.yml`，還是像 `mobile-crypto.yml` 那樣另開一支
  有觸發條件的。

## 驗收

- [x] 同一張標答表在真的瀏覽器裡跑過，六列全過
- [x] 故意把一列標答改壞，這一趟真的紅燈（不能只驗綠燈那一半）
- [x] 現有的兩趟 Node 測試照常，一支都沒被拿掉

## Comments

### 2026-11-05 待決的三題，維護者拍板

- **瀏覽器：Chrome 加真的 Safari。** 不跑 Firefox，也不用測試工具自帶的 WebKit，因為那不是 Safari 本人。
- **工具：Vitest 瀏覽器模式**（`@vitest/browser@3.2.7`）。原本打算配 playwright，為了開真 Safari 改配 `webdriverio`。
- **流程：併進 `test.yml`**，新增 `browser` job。Safari 只有 macOS 開得起來，所以這個 job 跑在 `macos-latest`。

### 2026-11-05 實作

- 設定在 `vitest.browser.config.ts`，指令是 `npm run test:browser`。
- **直接重用 `core/lib/cloud-crypto-vectors.test.ts`，沒有另寫測試。** 它一列呼叫一次 `checkVector()`，
  不走票面寫的 `checkAllVectors()`。後者也只是逐列叫同一支；這樣哪一列壞了會直接顯示那一列的名字。
- 這一趟不擋部署：`deploy.yml` 只跑 `npm test`，沒有改。

### 2026-11-05 本機結果（Windows，Chrome 155）

- **綠燈：** 9 條全過，含六列標答。`huge-backup` 動工前試跑約 0.6 秒，60 秒的逾時綽綽有餘。
- **`encryptWithFixedIv`：** 在瀏覽器裡行得通。`getRandomValues` 可覆寫，還原後抽到的值每次不同。
- **紅燈：** 把 `emoji` 的 `payloadSha256` 第一個字改掉，那一列失敗、其餘 8 條通過，退出碼 1。
  驗完用 `git checkout` 還原，`git status` 裡沒有標答表。
- **`npm test`：** 動工前與動工後都是 45 個檔、972 條全過。

Safari 這一半的證據見下一段的 CI 結果。

### 2026-11-05 CI 結果（macOS，node 22）

- **綠燈：** run `41947059840`（commit `77c81cb`），`browser` job 裡 Chrome 與 Safari 各 9 條，共 18 條全過，含兩邊各六列標答。
  整個 job 不到一分鐘。
- **紅燈：** run `41947274871`，臨時分支把 `emoji` 的 `payloadSha256` 改壞。Chrome 與 Safari 都只有那一列失敗，
  共 2 條失敗、16 條通過，退出碼 1。兩邊算出的摘要都是原本的 `37cfa216…`，對不上的只有被改壞的標答。
  驗完刪掉遠端的臨時分支，它順帶觸發的 iOS 流程也取消了。正式分支上標答表與 `cloud-crypto.ts` 相對 main 都沒有改動。
- **`npm test`：** 收尾時再跑一次，仍是 972 條全過。CI 的網頁版與手機版兩個 job 也都通過。

### 2026-11-05 與票面不符、以及踩到的事

- 票面的表把網頁版的實作寫成「瀏覽器的 `crypto.subtle`」，但沒有分瀏覽器。實際上這一趟只涵蓋 Chrome 系與 Safari，
  **Firefox 使用者仍然沒有人驗**。這是維護者的決定，不是漏掉。
- **Safari 沒有無頭模式**，`@vitest/browser` 3.2.7 開無頭會直接丟例外，所以設定寫 `headless: false`。
- **第一次 push 在 CI 紅燈（run `41946762446`），一條測試都沒跑。** Vitest 3.2.7 開跑前調視窗走 WebDriver BiDi，
  Safari 沒有那條連線。本機只開 Chrome，所以看不到。設定裡把內部指令 `__vitest_viewport` 換成空動作，升級 Vitest 時要回來確認。
- **本機第一次跑可能卡 60 秒然後逾時。** `webdriverio` 自動下載 `chromedriver` 後，在 node 26 上解壓那一步沒有做完，
  留下一個沒有 `chromedriver.exe` 的資料夾，下一趟直接報錯。手動解壓只要 1 秒，所以不是防毒或網路。CI 用 node 22，沒有這個問題；這個卡住是否只出現在 node 26，沒有另外驗。
- **Chrome 更新下載好但還沒重開時，版本會配錯。** 工具抓了 157 版的 `chromedriver`，實際跑的卻是 155 版，報
  `session not created`。本機解法是設環境變數 `CHROMEDRIVER_PATH` 指向配對的版本，不必改設定檔。
