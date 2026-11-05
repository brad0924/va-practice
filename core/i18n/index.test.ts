import { describe, it, expect, vi } from 'vitest';
import { initI18n, lang, setLang, t, type Key } from './index';
import zhHant from './zh-Hant';
import en from './en';
import ja from './ja';
import type { StorageLike } from '../lib/storage';

/** 一台裝置的本機儲存。記得每一格，才驗得出這個模組只碰自己那一格。 */
function fakeStorage(): StorageLike & { keys(): string[] } {
  const cells = new Map<string, string>();
  return {
    getItem: (key) => cells.get(key) ?? null,
    setItem: (key, value) => {
      cells.set(key, value);
    },
    removeItem: (key) => {
      cells.delete(key);
    },
    keys: () => [...cells.keys()],
  };
}

describe('查表', () => {
  it('取得繁體中文那一份的字串', () => {
    initI18n(fakeStorage(), 'zh-TW');
    expect(t('books.addButton')).toBe('＋ 新增單字本');
  });
});

describe('使用者選過語言', () => {
  it('選了日文就查日文那一份，裝置是什麼語言都不管', () => {
    const storage = fakeStorage();
    storage.setItem('va-practice:lang', 'ja');

    initI18n(storage, 'de-DE');
    expect(t('books.addButton')).toBe('＋ 単語帳を追加');
  });
});

describe('沒選過語言，跟著裝置走', () => {
  /** 主碼比對表見票 02。橫線後面砍掉再比，一條規則管三種語言。 */
  const cases: [system: string, expected: string][] = [
    ['zh-TW', '＋ 新增單字本'],
    // 簡體中文算「符合」，給繁體中文——讀繁中的門檻遠低於讀英文（spec 決定六）。
    ['zh-CN', '＋ 新增單字本'],
    ['ja-JP', '＋ 単語帳を追加'],
    ['de-DE', '+ Add vocabulary book'],
    // 韓文不再是支援的語言（spec 決定十四），走「其餘一切」那條。
    ['ko-KR', '+ Add vocabulary book'],
  ];

  for (const [system, expected] of cases) {
    it(`裝置是 ${system} 就給 ${expected}`, () => {
      initI18n(fakeStorage(), system);
      expect(t('books.addButton')).toBe(expected);
    });
  }

  it('選了「系統預設」也走同一條', () => {
    const storage = fakeStorage();
    storage.setItem('va-practice:lang', 'system');

    initI18n(storage, 'ja-JP');
    expect(t('books.addButton')).toBe('＋ 単語帳を追加');
  });

  it('那一格存了不認得的值就當成「系統預設」', () => {
    const storage = fakeStorage();
    // 'ko' 曾經是支援的語言（spec 決定十四砍掉），舊裝置上真的可能留著這種值。
    storage.setItem('va-practice:lang', 'ko');

    initI18n(storage, 'ja-JP');
    expect(t('books.addButton')).toBe('＋ 単語帳を追加');
  });
});

describe('切換語言', () => {
  it('選了英文之後查表立刻換一份，那一格也記下來', () => {
    const storage = fakeStorage();
    initI18n(storage, 'zh-TW');

    setLang('en');

    expect(t('books.addButton')).toBe('+ Add vocabulary book');
    expect(storage.getItem('va-practice:lang')).toBe('en');
  });

  it('選回「系統預設」就重新跟著裝置走，那一格記的是 system', () => {
    const storage = fakeStorage();
    initI18n(storage, 'ja-JP');
    setLang('en');

    setLang('system');

    expect(t('books.addButton')).toBe('＋ 単語帳を追加');
    expect(storage.getItem('va-practice:lang')).toBe('system');
  });

  it('目前選的是哪一個問得出來，沒選過就是 system', () => {
    const storage = fakeStorage();
    initI18n(storage, 'zh-TW');
    expect(lang()).toBe('system');

    setLang('ja');
    expect(lang()).toBe('ja');
  });

  it('只碰 va-practice:lang 這一格，不動資料與雲端那兩格', () => {
    const storage = fakeStorage();
    storage.setItem('va-practice:data', '{}');
    storage.setItem('va-practice:cloud', '{}');
    initI18n(storage, 'zh-TW');

    setLang('ja');

    expect(storage.keys()).toEqual(['va-practice:data', 'va-practice:cloud', 'va-practice:lang']);
  });
});

describe('帶參數的字串', () => {
  it('把參數代進佔位符，不靠字串拼接', () => {
    initI18n(fakeStorage(), 'zh-TW');
    expect(t('books.nameTaken', { name: 'N5 常用' })).toBe('已經有一本叫「N5 常用」了');
  });

  it('換一種語言時參數落在該語言自己的位置上', () => {
    initI18n(fakeStorage(), 'en-US');
    expect(t('books.nameTaken', { name: 'N5' })).toBe('A vocabulary book named "N5" already exists');
  });
});

/** 英文那份帶數量的字串。期望值寫完整句子，語法與文案任何一邊寫錯都會紅。 */
describe('單複數語法', () => {
  const sentences: [key: Key, params: Record<string, string | number>, expected: string][] = [
    ['books.cardCount', { count: 0 }, '0 cards'],
    ['books.cardCount', { count: 1 }, '1 card'],
    ['books.cardCount', { count: 2 }, '2 cards'],
    ['books.cardCount', { count: 10 }, '10 cards'],
    ['list.countAll', { total: 0 }, '0 cards'],
    ['list.countAll', { total: 1 }, '1 card'],
    ['list.countAll', { total: 2 }, '2 cards'],
    // 名詞跟著總數走，不是跟著符合的張數走。
    ['list.countMatched', { matched: 0, total: 2 }, '0 of 2 cards'],
    ['list.countMatched', { matched: 1, total: 1 }, '1 of 1 card'],
    ['list.countMatched', { matched: 1, total: 2 }, '1 of 2 cards'],
    ['list.countMatched', { matched: 2, total: 2 }, '2 of 2 cards'],
    ['books.imported', { count: 0 }, 'Imported 0 cards'],
    ['books.imported', { count: 1 }, 'Imported 1 card'],
    ['books.imported', { count: 2 }, 'Imported 2 cards'],
    ['books.skippedHeading', { count: 1 }, '1 entry already exists and was skipped:'],
    ['books.skippedHeading', { count: 2 }, '2 entries already exist and were skipped:'],
    [
      'books.deleteConfirm',
      { name: 'N5', count: 0 },
      'Delete "N5"? 0 cards and their review progress are deleted as well, and this cannot be undone.',
    ],
    [
      'books.deleteConfirm',
      { name: 'N5', count: 1 },
      'Delete "N5"? 1 card and its review progress are deleted as well, and this cannot be undone.',
    ],
    [
      'books.deleteConfirm',
      { name: 'N5', count: 2 },
      'Delete "N5"? 2 cards and their review progress are deleted as well, and this cannot be undone.',
    ],
    ['stats.modalTitle', { title: 'Now', count: 1 }, 'Now, 1 card'],
    ['stats.modalTitle', { title: 'Now', count: 2 }, 'Now, 2 cards'],
    ['reminder.body', { count: 1 }, '1 card due today'],
    ['reminder.body', { count: 2 }, '2 cards due today'],
    ...(['spelling', 'quiz'] as const).flatMap((mode) => {
      const rows: [Key, Record<string, number>, string][] = [
        [`${mode}.settledCorrect`, { points: 1 }, 'Correct · 1 point'],
        [`${mode}.settledCorrect`, { points: 2 }, 'Correct · 2 points'],
        [`${mode}.settledCorrect`, { points: 10 }, 'Correct · 10 points'],
        [`${mode}.settledWrong`, { points: 0 }, 'Wrong · 0 points'],
        [`${mode}.settledWrong`, { points: 1 }, 'Wrong · 1 point'],
        [`${mode}.settledWrong`, { points: 2 }, 'Wrong · 2 points'],
        [`${mode}.settledTimeout`, { points: 0 }, "Time's up · 0 points"],
        [`${mode}.settledTimeout`, { points: 1 }, "Time's up · 1 point"],
        [`${mode}.settledTimeout`, { points: 2 }, "Time's up · 2 points"],
      ];
      return rows;
    }),
  ];

  it.each(sentences)('%s %j → %s', (key, params, expected) => {
    initI18n(fakeStorage(), 'en-US');
    expect(t(key, params)).toBe(expected);
  });

  it('使用者打的字不算語法：單字本名字長得像語法也照原樣顯示', () => {
    initI18n(fakeStorage(), 'en-US');
    expect(t('books.deleteConfirm', { name: '{count|a|b}', count: 2 })).toBe(
      'Delete "{count|a|b}"? 2 cards and their review progress are deleted as well, and this cannot be undone.',
    );
  });

  it('使用者打的字裡有 $ 也照原樣顯示', () => {
    initI18n(fakeStorage(), 'en-US');
    expect(t('books.nameTaken', { name: "$&$'" })).toBe('A vocabulary book named "$&$\'" already exists');
  });

  it('沒有語法的字串不受影響', () => {
    initI18n(fakeStorage(), 'en-US');
    expect(t('filter.bookCount', { count: 1 })).toBe('1 selected');
    expect(t('review.remaining', { count: 1 })).toBe('1 left');
    expect(t('gemini.timeout', { seconds: 10 })).toBe('No reply after waiting more than 10 seconds');
  });

  it('中文與日文的數量字串不分單複數，1 和 2 同一種寫法', () => {
    initI18n(fakeStorage(), 'zh-TW');
    expect(t('books.cardCount', { count: 1 })).toBe('1 張');
    expect(t('books.cardCount', { count: 2 })).toBe('2 張');

    initI18n(fakeStorage(), 'ja-JP');
    expect(t('books.cardCount', { count: 1 })).toBe('1枚');
    expect(t('books.cardCount', { count: 2 })).toBe('2枚');
  });
});

/**
 * `typeof zhHant` 只看得出值是字串，看不出字串裡的語法對不對，
 * 這裡補上編譯抓不到的那一塊（ADR-0013）。
 */
describe('翻譯檔裡的單複數語法', () => {
  const syntaxIn = (text: string) => text.match(/\{[^{}]*\|[^{}]*\}/g) ?? [];

  it('英文：每段都是「參數、單數、複數」三段，參數是同一句佔位符用到的名字', () => {
    const broken = Object.entries(en).flatMap(([key, text]) =>
      syntaxIn(text)
        .filter((syntax) => {
          const parts = syntax.slice(1, -1).split('|');
          return parts.length !== 3 || parts.some((part) => part === '') || !text.includes(`{${parts[0]}}`);
        })
        .map((syntax) => `${key}: ${syntax}`),
    );

    expect(broken).toEqual([]);
  });

  it('英文：語法的分支裡沒有夾大括號', () => {
    // 分支裡的 `{` 會讓上面那支的樣式比對不到，要另外擋。
    const nested = Object.entries(en)
      .filter(([, text]) => /\{[^{}]*\{|\}[^{}]*\}/.test(text))
      .map(([key]) => key);

    expect(nested).toEqual([]);
  });

  it.each([
    ['zh-Hant', zhHant],
    ['ja', ja],
  ])('%s 不含這個語法：這兩種語言沒有單複數', (_name, table) => {
    const found = Object.entries(table).filter(([, text]) => syntaxIn(text).length > 0);
    expect(found).toEqual([]);
  });
});

describe('還沒接上這台裝置', () => {
  it('沒呼叫過 initI18n 就查表會直接丟例外', async () => {
    // 拿一份沒被本檔其他測試接過線的模組。最可能踩到這條的是「在模組載入的當下
    // 就呼叫 t()」——例如寫在 module-level 常數裡，那比 app.ts 接線還早。
    vi.resetModules();
    const fresh = await import('./index');

    expect(() => fresh.t('books.addButton')).toThrow('i18n 還沒啟動');
  });
});

describe('那一格被塞了奇怪的東西', () => {
  // `in` 會走原型鏈，'constructor' 那類名字會被當成合法語言、接著查表查到 undefined。
  it.each(['constructor', 'toString', '__proto__'])('存了 %s 也一樣當成「系統預設」', (junk) => {
    const storage = fakeStorage();
    storage.setItem('va-practice:lang', junk);

    initI18n(storage, 'ja-JP');
    expect(t('books.addButton')).toBe('＋ 単語帳を追加');
  });
});
