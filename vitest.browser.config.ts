import { defineConfig } from 'vitest/config';

/**
 * 在**真的瀏覽器**裡跑雲端備份的標答表（`.scratch/crypto-vectors-real-browser/issues/01`）。
 *
 * `npm test` 走 `vite.config.ts`，用的是 Node 內建的加解密。使用者電腦上跑的是瀏覽器的
 * `crypto.subtle`，只有這一趟量得到那一份。兩趟跑同一支測試檔，並列，不互相取代。
 *
 * **這一份不繼承 `vite.config.ts`。** 那邊的 PWA 外掛與 `core/test-setup.ts` 這一趟都用不到，
 * 標答表也不走 `@core/` 別名。
 *
 * **Safari 只有 Mac 上開得起來，而且它沒有無頭模式。** 所以底下寫 `headless: false`，
 * 不寫的話 CI 上會預設成無頭，Safari 當場丟例外。在別的系統上用
 * `npm run test:browser -- --project=chrome` 只跑 Chrome。這裡刻意不依作業系統自動略過
 * Safari：CI 少跑一半時，畫面上仍然會是綠的。
 */
export default defineConfig({
  // 不然 Vite 會順手預先轉譯 `src/` 的畫面程式，而這份設定沒有 `@core/` 別名，
  // log 裡會多一長串與標答表無關的解析錯誤。
  server: { preTransformRequests: false },
  test: {
    include: ['core/lib/cloud-crypto-vectors.test.ts'],
    browser: {
      enabled: true,
      provider: 'webdriverio',
      headless: false,
      screenshotFailures: false,
      commands: {
        // Vitest 3.2.7 開跑前會調視窗大小，走的是 WebDriver BiDi，而 Safari 沒有那條連線，
        // 一條測試都跑不到就丟例外。標答表只算加解密，用不到視窗大小，所以換成空動作。
        // 這是 Vitest 的內部指令名，升級 Vitest 時要回來確認還需不需要。
        __vitest_viewport: async () => {},
      },
      instances: [{ browser: 'chrome', headless: true }, { browser: 'safari' }],
    },
  },
});
