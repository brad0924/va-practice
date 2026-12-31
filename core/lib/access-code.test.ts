import { describe, it, expect, vi } from 'vitest';
import { createAccessCode, ACCESS_CODE_KEY, type AccessCodeHooks } from './access-code';
import { CLOUD_PAYLOAD_LIMIT } from './cloud-backup';
import { deriveCodeKeys, decrypt } from './cloud-crypto';
import { DATA_VERSION, type StorageLike } from './storage';
import { DEFAULT_EASE } from './review';
import type { AppData } from './types';
import zhHant from '../i18n/zh-Hant';

/** 一份認得出是誰的資料：`mark` 解密後找得回來。 */
function appData(mark: string): AppData {
  return {
    version: DATA_VERSION,
    books: [{ id: 'book', name: '我的單字' }],
    cards: [{ id: mark, bookId: 'book', text: mark, meaning: mark, interval: null, ease: DEFAULT_EASE, due: null }],
    scopes: { review: ['book'], list: ['book'], stats: ['book'] },
    updatedAt: 0,
  };
}

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

interface Sent {
  url: string;
  body: { fingerprint: string; prev: string; open: { payload: string; updatedAt: unknown } };
}

function fakeHooks(status = 200) {
  const storage = memoryStorage();
  const sent: Sent[] = [];
  const statuses: string[] = [];
  const hooks: AccessCodeHooks = {
    storage,
    fetch: async (url, init) => {
      sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify({ open: { updatedAt: 12345 } }), { status });
    },
    onStatus: (message) => statuses.push(message),
  };
  return { hooks, storage, sent, statuses };
}

describe('存取代碼', () => {
  it('未產生代碼時 push 完全靜默，一個請求都不發', async () => {
    const { hooks, sent } = fakeHooks();
    const access = createAccessCode(hooks);
    expect(access.code()).toBeNull();
    access.push(appData('焦がす'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(sent).toHaveLength(0);
  });

  it('產生代碼：存本機獨立一格、熵至少 128 bits、當下上傳一份到代碼節點', async () => {
    const { hooks, storage, sent } = fakeHooks();
    const access = createAccessCode(hooks);
    const code = await access.generate(appData('焦がす'));

    expect(storage.map.get(ACCESS_CODE_KEY)).toBe(code);
    expect(access.code()).toBe(code);
    // hex 編碼：32 位元組即 64 個 hex 字元，256 bits 熵。
    expect(code).toMatch(/^[0-9a-f]{64}$/);

    expect(sent).toHaveLength(1);
    const keys = await deriveCodeKeys(code);
    expect(sent[0].url).toContain(`/codes/${keys.path}.json`);
    expect(sent[0].url).not.toContain(code);
    expect(sent[0].body.fingerprint).toBe(keys.fingerprint);
    expect(sent[0].body.prev).toBe(keys.fingerprint);
    expect(sent[0].body.open.updatedAt).toEqual({ '.sv': 'timestamp' });
    const plain = JSON.parse(await decrypt(keys.key, sent[0].body.open.payload));
    expect(plain.cards[0].text).toBe('焦がす');
  });

  it('資料變動時同步更新代碼節點', async () => {
    const { hooks, sent } = fakeHooks();
    const access = createAccessCode(hooks);
    await access.generate(appData('一'));
    access.push(appData('二'));
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    const keys = await deriveCodeKeys(access.code()!);
    const plain = JSON.parse(await decrypt(keys.key, sent[1].body.open.payload));
    expect(plain.cards[0].text).toBe('二');
  });

  it('重開 app 後記得代碼，push 照常同步', async () => {
    const { hooks, sent } = fakeHooks();
    const first = createAccessCode(hooks);
    const code = await first.generate(appData('一'));
    const second = createAccessCode(hooks);
    expect(second.code()).toBe(code);
    second.push(appData('二'));
    await vi.waitFor(() => expect(sent).toHaveLength(2));
  });

  it('payload 超限擋下，不送出，狀態字講明', { timeout: 20_000 }, async () => {
    const { hooks, sent, statuses } = fakeHooks();
    const access = createAccessCode(hooks);
    await access.generate(appData('一'));
    const big = appData('x'.repeat(CLOUD_PAYLOAD_LIMIT));
    access.push(big);
    await vi.waitFor(() => expect(statuses.at(-1)).toBe(zhHant['cloud.tooLarge']));
    expect(sent).toHaveLength(1);
    expect(statuses.at(-1)).toBe(zhHant['cloud.tooLarge']);
  });

  it('寫入被拒（401）呈現狀態字，不再重送', async () => {
    const { hooks, sent, statuses } = fakeHooks(401);
    const access = createAccessCode(hooks);
    await expect(access.generate(appData('一'))).rejects.toThrow();
    expect(sent).toHaveLength(1);
    expect(statuses.length).toBeGreaterThan(0);
  });

  it('產生上傳失敗後 retry 補傳目前整份，不必等下一次資料變動', async () => {
    let status = 401;
    const storage = memoryStorage();
    const sent: Sent[] = [];
    const hooks: AccessCodeHooks = {
      storage,
      fetch: async (url, init) => {
        sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        return new Response(JSON.stringify({ open: { updatedAt: 1 } }), { status });
      },
      onStatus: () => {},
    };
    const access = createAccessCode(hooks);
    await expect(access.generate(appData('一'))).rejects.toThrow();
    expect(sent).toHaveLength(1);
    status = 200;
    access.retry();
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    const keys = await deriveCodeKeys(access.code()!);
    const plain = JSON.parse(await decrypt(keys.key, sent[1].body.open.payload));
    expect(plain.cards[0].text).toBe('一');
  });

  it('產生上傳失敗後重開 app，begin 補傳目前整份', async () => {
    let status = 401;
    const storage = memoryStorage();
    const sent: Sent[] = [];
    const hooks: AccessCodeHooks = {
      storage,
      fetch: async (url, init) => {
        sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        return new Response(JSON.stringify({ open: { updatedAt: 1 } }), { status });
      },
      onStatus: () => {},
    };
    await expect(createAccessCode(hooks).generate(appData('一'))).rejects.toThrow();
    status = 200;
    createAccessCode(hooks).begin(appData('二'));
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    const keys = await deriveCodeKeys(storage.map.get(ACCESS_CODE_KEY)!);
    const plain = JSON.parse(await decrypt(keys.key, sent[1].body.open.payload));
    expect(plain.cards[0].text).toBe('二');
  });

  it('上傳成功後重開 app，begin 不重送', async () => {
    const { hooks, sent } = fakeHooks();
    const access = createAccessCode(hooks);
    await access.generate(appData('一'));
    createAccessCode(hooks).begin(appData('一'));
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(sent).toHaveLength(1);
  });

  it('generate 與 push 並發時序列化寫入，最後一份是最新資料', async () => {
    const storage = memoryStorage();
    const sent: Sent[] = [];
    let inFlight = 0;
    let maxInFlight = 0;
    const hooks: AccessCodeHooks = {
      storage,
      fetch: async (url, init) => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 20));
        sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        inFlight -= 1;
        return new Response(JSON.stringify({ open: { updatedAt: 1 } }), { status: 200 });
      },
      onStatus: () => {},
    };
    const access = createAccessCode(hooks);
    const generating = access.generate(appData('舊'));
    access.push(appData('新'));
    await generating;
    await vi.waitFor(() => expect(sent.length).toBeGreaterThanOrEqual(1));
    expect(maxInFlight).toBe(1);
    const keys = await deriveCodeKeys(access.code()!);
    const plain = JSON.parse(await decrypt(keys.key, sent.at(-1)!.body.open.payload));
    expect(plain.cards[0].text).toBe('新');
  });
});
