/**
 * 存取代碼：讓外部助理用一組代碼拿到整份資料，幫維護者新增卡片（spec #2）。
 *
 * 形狀與雲端備份平行：同一份資料，用代碼派生的金鑰再加密一份，放在
 * Firebase 的 `codes/<代碼雜湊>/` 節點。代碼原文只存本機這一格與維護者
 * 貼給助理的那份，雲端上只有雜湊路徑與密文。
 *
 * 代碼等同整份資料的鑰匙：拿到代碼的人能解密那份、也能整份覆寫。
 * 這是維護者已知並接受的取捨（spec #2），換來的是不必把暱稱密碼交出去。
 *
 * 未產生代碼時本模組完全靜默，一個網路請求都不發，行為與沒有這個功能一樣。
 * 拉取（開啟時判定新舊）與重新產生撤銷舊碼是後續票（#4、#5），不在這裡。
 */
import { t } from '../i18n';
import { AppError, toMessage } from './app-error';
import type { AppData } from './types';
import type { StorageLike } from './storage';
import { deriveCodeKeys, encrypt, type CloudKeys } from './cloud-crypto';
import { CLOUD_PAYLOAD_LIMIT } from './cloud-backup';
import { FIREBASE_DATABASE } from './firebase';

/** 記住存取代碼的地方。與 `va-practice:data`、`va-practice:cloud`、`va-practice:gemini` 互不相干。 */
export const ACCESS_CODE_KEY = 'va-practice:access-code';

/** 欠帳標記那一格：有一份資料還沒成功上傳到代碼節點，重開 app 要補傳。 */
export const ACCESS_CODE_PENDING_KEY = 'va-practice:access-code-pending';

/** 代碼的隨機位元組數。32 位元組即 256 bits 熵，遠高於 128 bits 的要求。 */
const CODE_BYTES = 32;

class RejectedByCloud extends AppError {
  constructor() {
    super('accessCode.rejected');
  }
}

class TooLarge extends AppError {
  constructor() {
    super('cloud.tooLarge');
  }
}

function statusFor(error: unknown): string {
  if (error instanceof RejectedByCloud || error instanceof TooLarge) return toMessage(error);
  return t('cloud.offlineNote');
}

export interface AccessCode {
  /** 目前的代碼，未產生為 null。 */
  code(): string | null;
  /**
   * 產生一組新代碼、存本機，並把目前整份資料上傳到代碼節點。
   * 上傳失敗時拋出可直接顯示的訊息，代碼仍留在本機，待補傳的那份也留著：
   * 之後 retry() 或重開 app 的 begin() 會補傳，不必等下一次資料變動。
   */
  generate(data: AppData): Promise<string>;
  /** 開 app 時呼叫：上次上傳失敗留下的待補傳，用目前整份補上。沒欠帳就靜默。 */
  begin(data: AppData): void;
  /** 本機資料有變動。未產生代碼時連記都不記，維持完全靜默。 */
  push(data: AppData): void;
  /**
   * 把待推的那份再送一次，並解除同 session 的 blocked。
   * 何時重試由接線層決定（online 事件），與雲端備份同一立場。
   */
  retry(): void;
}

export interface AccessCodeHooks {
  storage: StorageLike;
  fetch: typeof fetch;
  /** 畫面角落那行小狀態字；空字串代表收起來。與雲端備份共用同一行。 */
  onStatus(message: string): void;
}

export function createAccessCode(hooks: AccessCodeHooks): AccessCode {
  /** 派生好的金鑰，連同它是哪一組代碼的——代碼換了就重派，不會拿舊鑰匙寫新節點。 */
  let cached: { code: string; keys: CloudKeys } | null = null;
  /** 待推的那一份。永遠只留最後一份——推的是整份，中間那幾份沒有意義。 */
  let pending: AppData | null = null;
  /** 正在送的那一輪。generate 與 push 共用同一條序列化路徑，不並發 PUT。 */
  let flushing: Promise<unknown> | null = null;
  /** 雲端拒絕了我們的指紋。只擋同 session 的無意義重送；retry() 與重開 app 都能再試。 */
  let blocked = false;

  function recall(): string | null {
    const saved = hooks.storage.getItem(ACCESS_CODE_KEY);
    return saved === null || saved === '' ? null : saved;
  }

  /**
   * 欠帳標記：有一份資料還沒成功上傳到代碼節點。
   * 存本機是為了重開 app 後 begin() 知道要補傳；成功送完就清掉，
   * 平常開 app 不會白白多送一次。
   */
  function markOwed(): void {
    hooks.storage.setItem(ACCESS_CODE_PENDING_KEY, '1');
  }

  function clearOwed(): void {
    hooks.storage.removeItem(ACCESS_CODE_PENDING_KEY);
  }

  function owesUpload(): boolean {
    return hooks.storage.getItem(ACCESS_CODE_PENDING_KEY) !== null;
  }

  async function write(code: string, data: AppData): Promise<void> {
    if (cached?.code !== code) cached = { code, keys: await deriveCodeKeys(code) };
    const { keys } = cached;
    const payload = await encrypt(keys.key, JSON.stringify(data));
    if (payload.length > CLOUD_PAYLOAD_LIMIT) throw new TooLarge();
    const response = await hooks.fetch(`${FIREBASE_DATABASE}/codes/${keys.path}.json`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fingerprint: keys.fingerprint,
        prev: keys.fingerprint,
        open: { payload, updatedAt: { '.sv': 'timestamp' } },
      }),
    });
    if (response.status === 401) throw new RejectedByCloud();
    if (!response.ok) throw new AppError('cloud.writeFailed', { status: response.status });
  }

  /**
   * 把 pending 送完。回傳失敗的原因，成功或沒事可做回傳 null，本身不拋——
   * push／retry 不等結果，generate 則看回傳值決定要不要拋給畫面。
   * 已有一輪在送就回傳那一輪，呼叫端等的是同一個完成點，不會並發。
   */
  function flush(): Promise<unknown> {
    if (flushing !== null) return flushing;
    if (blocked || pending === null || recall() === null) return Promise.resolve(null);
    flushing = (async (): Promise<unknown> => {
      try {
        while (pending !== null) {
          const code = recall();
          if (code === null) return null;
          const snapshot: AppData = pending;
          await write(code, snapshot);
          if (pending === snapshot) pending = null;
        }
        clearOwed();
        hooks.onStatus('');
        return null;
      } catch (error) {
        // 待推的那份與欠帳標記都留著，retry() 或重開 app 再補。
        if (error instanceof RejectedByCloud) blocked = true;
        hooks.onStatus(statusFor(error));
        return error;
      } finally {
        flushing = null;
      }
    })();
    return flushing;
  }

  /** 排入一份待推並開始送。欠帳先記下，送成功才清。 */
  function enqueue(data: AppData): Promise<unknown> {
    pending = data;
    markOwed();
    return flush();
  }

  return {
    code() {
      return recall();
    },

    async generate(data) {
      const bytes = crypto.getRandomValues(new Uint8Array(CODE_BYTES));
      const code = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
      hooks.storage.setItem(ACCESS_CODE_KEY, code);
      blocked = false;
      const error = await enqueue(data);
      if (error !== null) {
        throw error instanceof AppError ? error : new AppError('cloud.offlineNote');
      }
      return code;
    },

    begin(data) {
      if (recall() === null || !owesUpload()) return;
      void enqueue(data);
    },

    push(data) {
      if (recall() === null) return;
      void enqueue(data);
    },

    retry() {
      blocked = false;
      void flush();
    },
  };
}
