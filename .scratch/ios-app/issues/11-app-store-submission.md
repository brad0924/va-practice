# 11 — 送審上架

Status: needs-triage
Type: enhancement
Blocked by: `.scratch/rn-rewrite/issues/20`（TestFlight build）, 20（多語系素材）

> **blocker 清單換過（2026-09-03）。** 原本那行是 `03, 04, 05, 06, 07, 08, 09, 10, 20, 21`，
> 全是 Capacitor 版的票號——要送審的已經改成 React Native 版，那些票沒有一張對得上，
> 而且 `21`（app 圖示）本身已經 `done`。改成現在這兩條：先有一個 React Native 版的
> TestFlight build（`rn-rewrite 20`），再有多語系上架素材（本目錄的 `20`）。
> 這只是把清單修正到對得上現況，**凍結的決定沒有變**，見下一段。

> **上架被擋住了（2026-08-24）。** 維護者決定 Capacitor 版不先送審，等 React Native 改寫版
> 好了才一起送，而且**不設回頭看的時間點**。這張票的規格沒有問題，是時機被凍結——`Status`
> 因此從 `ready-for-agent` 改成 `needs-triage`，避免有人直接拿去執行。決定與代價見
> `.scratch/rn-rewrite/spec.md` 的〈上架〉。

> **送審內容換成 React Native 版（2026-11-05 訂正）。** 票 `rn-rewrite 21` 已刪掉 Capacitor 版，
> 所以「要做什麼」、決定與驗收都改成 React Native 版。讀音預填也改了：票 `fixed-gemini-key 05`
> 定案 iOS 版預設啟用、用維護者的固定金鑰，舊寫法「自備金鑰、預設關閉」已劃掉。
> 這只是把內容修正到對得上現況，**凍結的決定沒有變**，上架仍然不設時間點。

決策背景見 `../spec.md`。

> **這一段已經過去了（2026-09-03）**：`21` 與 `22` 都是 `done`，手機上的圖示現在是
> 鉄紺底的玻璃格「単語」。React Native 版的 `mobile/assets/icon.png` 與它 md5 相同，
> 同一份 `scripts/icon.svg` 產出來的。`21` 因此從 blocker 清單拿掉。底下留著當紀錄。

> ~~**21 是後來加的**~~：裝在手機上的 app 圖示至今仍是 `cap add ios` 留下的 Capacitor 範例圖。
> `04` 做的是 App Store Connect 那張，不是這張，兩者是不同的檔案。帶著範本素材送審是
> 「App 尚未完成」這類退件的典型理由，所以擋住。實際落在哪一條準則寫進本票時再查。

> **20 是後來加的**（`.scratch/i18n/` 那輪 `/grilling`）：維護者決定上架中日韓三國，App Store 頁面素材因此要出三語，而截圖要有各語言的介面、得等 i18n 做完。
>
> 這條 blocker 是**時程選擇而非技術必然**——App Store 的上架語系可以事後追加、不需重送 build，所以「先用繁中送審上架、之後補日韓語系」是走得通的。選擇擋住只是因為暫時不急著送審。想改回先送審的話，把 `20` 從上面那行拿掉即可。

## 要做什麼

把 React Native 版送進 App Store，直到任何人都能搜尋到並安裝這支 app。

這是唯一一張沒有程式碼產出的票，但它是整件事的目的。

## 前置條件（維護者自理，不是實作內容）

在開始這張票之前必須先備妥：

- **Apple Developer Program 會籍**（US$99/年，審核可能要數天，宜及早申請）
- **App 名稱**（App Store 上不可與他人重複）
- ~~**Bundle ID**~~ — 已於票 01 定案為 `io.github.brad0924.vapractice`（走 TestFlight 必須先建 app 記錄，Bundle ID 因此提前綁死）

## 決定

### ~~build 由人工在 Mac 上執行，不做 CI~~ — 訂正：走 CI，手動觸發

訂正於票 01。原決定的前提是「有 Mac 可人工 build」，但維護者的開發機是 Windows 且無 Mac，前提不成立。

現況：`.github/workflows/ios-testflight.yml` 在 macOS runner 上用 `expo prebuild` 編 `mobile/` 並上傳 TestFlight，`workflow_dispatch` 手動觸發。「不綁在 push 上」維持原決定的精神——每跑一次就佔一個 build number，自動化沒有價值。**送審一律人工**，這張票的送審步驟不進 CI。

### 資料揭露要照實填

App Store Connect 的隱私問卷。實話是最好答的：

- 不收集分析數據、不含第三方追蹤
- 雲端備份為端對端加密，伺服器端只存得到密文，且無帳號系統、不收電子郵件
- ~~Gemini 讀音預填由使用者自備金鑰、只存本機，且**預設關閉**~~
- Gemini 讀音預填在 iOS 版**預設啟用**：使用者打的日文詞條會經過維護者的 Firebase 專案，再由 Google 處理。問卷至少要重新檢查 User Content，實際勾選以當下表單為準（見 `.scratch/fixed-gemini-key/issues/05`）

### 審查說明要主動講清楚兩件事

- **這不是網站包殼**：主動列出推播提醒（會依複習排程計算、只在該提醒時提醒）、原生日文語音、Keychain 憑證、觸覺回饋。準則 4.2 是本案最可能的退件理由，先講贏過被問。
- ~~**讀音預填需自備金鑰**：說明該功能預設關閉、不影響核心功能，審查員不必設定金鑰也能完整測試 app。~~
- **讀音預填不用設定**：說明該功能預設啟用，由 Firebase AI Logic 提供，審查員不必輸入金鑰就能測試。

### 退件不是終點

若因 4.2 被退，可補件申訴或再加功能重送。已完成的工程不受影響。若確定被退，把退件理由與往返記錄追加在本檔 `## Comments`，供日後參考。

## 這張票不做的事

- 不改任何程式碼——若送審過程中發現缺陷，另開票，不要在這張票裡順手修
- 不做 TestFlight 外部測試的招募
- 不做 App Store 的行銷素材優化（截圖、關鍵字）超出送審必要的範圍

## 驗收

- [ ] App Store Connect 上建立好 app 記錄，名稱與 Bundle ID 確定
- [ ] 隱私權政策網址填入，且該網址可正常開啟（來自 04）
- [ ] 資料揭露問卷照實填寫完成
- [ ] 上傳的是 React Native 版的 build，且包含四項原生能力（推播提醒、原生日文語音、Keychain 憑證、觸覺回饋）
- [ ] 送審用的截圖與說明備妥
- [ ] 審查說明主動涵蓋四項原生能力與「讀音預填預設啟用、不用設定」
- [ ] 送出審查
- [ ] 通過並上架；若被退件，退件理由與往返記錄寫進本檔 `## Comments`
