import type { App } from '../app';
import { lang, t, type LangChoice } from '@core/i18n';
import { toMessage } from '@core/lib/app-error';
import { toDateKey } from '@core/lib/review';
import { el, button, download } from './dom';
import { booksSection } from './books-section';

/**
 * 這一頁五段常駐的說明文字都搬進翻譯檔了，各自為什麼非講不可仍記在這裡：
 *
 * - `data.langHint`：語言的選擇只留在這台裝置，不進雲端也不進備份檔（見 spec 決定五）。
 * - `data.cloudHint`：最後一句不是客套話。密碼同時是加密金鑰，遺失即無法復原是機制
 *   決定的（見 ADR-0003）。iOS 上把密碼交給 iCloud 鑰匙圈保管降低了忘記的機率，但
 *   沒有消除它——使用者可能沒開鑰匙圈，或整個換掉 Apple ID。因此必須同時指出唯一
 *   不依賴密碼的後路（見 spec 決定十三）。
 * - `data.changeHint`：換密碼的後果是機制決定的，不是可以藏起來的細節——密碼同時是
 *   雲端的指紋與金鑰，換掉之後舊密碼既推不上去也解不開（見 spec 決定 9）。
 * - `data.geminiHint`：「不要開計費」是這個設計唯一的保險。金鑰只存在本機、不上雲也
 *   不進匯出檔，但真的外洩時，沒綁卡的金鑰代價只是免費額度被別人用掉，不會生出帳單
 *   （見 issue 01 決定 7）。
 *
 * 五段一律在畫的那一刻才查表。寫成模組層常數的話會在 `initI18n()` 之前就算完，
 * 而且切語言之後不會跟著換。
 */

export function dataView(app: App): HTMLElement {
  const screen = el('div', 'screen');

  const header = el('header', 'bar');
  // 往隔壁畫面的鈕由底部導覽列接手（`web-tab-bar/01`），標題列只剩標題。
  header.append(el('span', 'bar-title', t('nav.data')));

  const main = el('main', 'panel');
  // 單字本擺最上面：它是這一頁的主角，其餘幾區都是設定好就很久不再碰的東西。
  // 介面語言排在那幾區之首：語言是「app 用什麼話跟你說」，比底下三區都基礎，
  // 而看不懂畫面的人來找語言選單時，越上面越容易找到（spec 決定十）。
  main.append(booksSection(app), langSection(app), cloudSection(app), geminiSection(app), accessCodeSection(app), fileSection(app));

  screen.append(header, main);
  return screen;
}

/**
 * 介面語言。整個 i18n 需求裡使用者唯一看得到的新東西。
 *
 * 用 `<select>` 而不是自製清單：`editor-view.ts` 的單字本選擇已經是同一種元件，
 * 而 iPhone 上它叫出來的是系統原生的選取介面，滑動與點擊的手感不必自己調
 * （spec 決定十）。
 *
 * 換完不必重開 app：`app.setLang()` 存好之後把當前畫面重畫一次，
 * 這一頁本來就是整片重畫的（票 02）。
 */
function langSection(app: App): HTMLElement {
  // 四個選項的文字**不隨介面語言變**，只有「系統預設」例外——它沒有自稱。
  // 理由很實際：萬一手滑切到看不懂的語言，滿畫面日文的時候「繁體中文」那四個字
  // 還認得出來，找得回來；用當前介面語言寫的話就變成一場猜謎（spec 決定十）。
  const choices: [LangChoice, string][] = [
    ['system', t('data.langSystem')],
    ['zh-Hant', '繁體中文'],
    ['en', 'English'],
    ['ja', '日本語'],
  ];

  const select = el('select', 'field');
  for (const [value, label] of choices) {
    const option = el('option', '', label);
    option.value = value;
    select.append(option);
  }
  select.value = lang();

  // 值只可能是上面那四個之一：選單裡沒有別的東西，使用者也塞不進第五個。
  select.addEventListener('change', () => app.setLang(select.value as LangChoice));

  const section = el('section', 'section');
  section.append(
    el('h2', 'section-title', t('data.langTitle')),
    // 借 .form 的直排與間距，這一段不必另外一套版面（與 list-view.ts 的空狀態同一招）。
    el('div', 'form', select, el('p', 'hint', t('data.langHint'))),
  );
  return section;
}

/**
 * 雲端備份：未登入時是一組暱稱密碼欄位，登入後是換密碼與停止備份兩個控制項。
 * iOS 上多一個狀態——**記得暱稱、但這台裝置拒絕過**，那時給的是一條反悔的路。
 */
function cloudSection(app: App): HTMLElement {
  const section = el('section', 'section');
  section.append(el('h2', 'section-title', t('data.cloudTitle')));

  const signedInAs = app.cloud.nickname();

  if (signedInAs !== null) {
    section.append(
      el('p', 'hint', t('data.signedInAs', { nickname: signedInAs })),
      el('h3', 'subsection-title', t('data.changePasswordTitle')),
      changePasswordForm(app),
      button('danger', t('data.stopBackup'), () => {
        if (!confirm(t('data.stopConfirm'))) return;
        app.cloud.signOut();
        // 重畫成未登入的樣子，暱稱密碼欄位跟著回來。
        app.showData();
      }),
    );
    return section;
  }

  const nickname = el('input', 'field');
  nickname.type = 'text';
  nickname.autocapitalize = 'off';
  nickname.spellcheck = false;
  nickname.autocomplete = 'username';

  const password = el('input', 'field');
  password.type = 'password';
  password.autocomplete = 'current-password';

  const error = el('p', 'error');

  const submit = el('button', 'primary', t('data.signIn'));
  submit.type = 'submit';

  const form = el('form', 'form');
  form.append(
    el('p', 'hint', t('data.cloudHint')),
    labelled(t('data.nickname'), nickname),
    labelled(t('data.password'), password),
    error,
    el('div', 'form-actions', submit),
  );

  /** 把送出鈕放回可以再按的樣子。沒登入成的兩條路（按了取消、出錯）都要走它。 */
  const restore = (): void => {
    submit.disabled = false;
    submit.textContent = t('data.signIn');
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    error.textContent = '';
    submit.disabled = true;
    submit.textContent = t('data.connecting');
    void app.cloud
      .signIn(nickname.value, password.value, app.data)
      .then((signedIn) => {
        // 使用者在確認框按了取消：沒有登入，本機與雲端都一個字沒動（`ADR-0020`）。
        // 那不是錯誤，因此不寫錯誤字、也不算同意，只把按鈕放回去。
        if (!signedIn) {
          restore();
          return;
        }
        // 重畫成已登入的樣子。拉到雲端資料的情形下這裡是第二次重畫，內容相同。
        app.showData();
      })
      .catch((reason: unknown) => {
        error.textContent = toMessage(reason);
        restore();
      });
  });

  section.append(form);
  return section;
}

/**
 * 換密碼。成功後不重畫整個畫面——畫面上其他東西都沒變，
 * 就地清空欄位並留一句成功訊息，使用者才看得到「換掉了」這件事。
 */
function changePasswordForm(app: App): HTMLElement {
  const password = el('input', 'field');
  password.type = 'password';
  password.autocomplete = 'new-password';

  const error = el('p', 'error');
  const status = el('p', 'status');

  const submit = el('button', 'primary', t('data.updatePassword'));
  submit.type = 'submit';

  const form = el('form', 'form');
  form.append(
    labelled(t('data.newPassword'), password),
    el('p', 'hint', t('data.changeHint')),
    error,
    status,
    el('div', 'form-actions', submit),
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    error.textContent = '';
    status.textContent = '';
    submit.disabled = true;
    submit.textContent = t('data.connecting');
    void app.cloud
      .changePassword(password.value, app.data)
      .then(() => {
        password.value = '';
        status.textContent = t('data.passwordUpdated');
      })
      .catch((reason: unknown) => {
        error.textContent = toMessage(reason);
      })
      .finally(() => {
        submit.disabled = false;
        submit.textContent = t('data.updatePassword');
      });
  });

  return form;
}

/**
 * Gemini 金鑰。已設定時畫面上只剩一行狀態字與清除鍵——連輸入框都收起來，
 * 已存的金鑰因此沒有任何回顯的機會；要換金鑰就清掉再貼一次（見 issue 01 決定 6）。
 * 這也與上面的雲端備份區塊同形：設定完成後表單換成控制項。
 */
function geminiSection(app: App): HTMLElement {
  const section = el('section', 'section');
  section.append(el('h2', 'section-title', t('data.geminiTitle')));

  if (app.gemini.read() !== null) {
    section.append(
      el('p', 'hint', t('data.geminiSet')),
      button('danger', t('data.geminiClear'), () => {
        app.gemini.write(null);
        // 重畫成未設定的樣子，輸入框跟著回來。
        app.showData();
      }),
    );
    return section;
  }

  const key = el('input', 'field');
  key.type = 'password';
  key.autocapitalize = 'off';
  key.spellcheck = false;
  key.autocomplete = 'off';

  const submit = el('button', 'primary', t('data.geminiSave'));
  submit.type = 'submit';

  const form = el('form', 'form');
  form.append(
    el('p', 'hint', t('data.geminiHint')),
    labelled(t('data.geminiLabel'), key),
    el('div', 'form-actions', submit),
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // 空的輸入框沒有東西可存，按了就當沒按——不必重畫。
    if (key.value.trim() === '') return;
    app.gemini.write(key.value);
    // 重畫成已設定的樣子：輸入框收起來，清除鍵出現。
    app.showData();
  });

  section.append(form);
  return section;
}


/**
 * 存取代碼：產生後顯示代碼與複製鈕，讓維護者貼給外部助理（spec #2）。
 * 與 Gemini 金鑰不同，代碼必須看得到才貼得出去，因此明文顯示；
 * 它等同整份資料的鑰匙，說明文字把這件事講在前面。
 * 重新產生撤銷舊碼是後續票（#5），這裡不提供。
 */
/**
 * 產生代碼上傳失敗的那句錯誤，要活過 showData() 的重畫。
 * 重畫會把整個畫面換掉，錯誤字寫在舊畫面上等於沒寫——使用者看到代碼出現，
 * 會以為一切成功。先寄放在這裡，重畫後的那一段把它顯示出來，用過即清。
 */
let accessCodeGenerateError: string | null = null;

function accessCodeSection(app: App): HTMLElement {
  const section = el('section', 'section');
  section.append(el('h2', 'section-title', t('data.accessCodeTitle')));

  const existing = app.accessCode.code();
  if (existing !== null) {
    const code = el('input', 'field');
    code.type = 'text';
    code.readOnly = true;
    code.value = existing;
    const status = el('p', 'status');
    const generateError = accessCodeGenerateError;
    accessCodeGenerateError = null;
    section.append(
      el('p', 'hint', t('data.accessCodeHint')),
      ...(generateError === null
        ? []
        : [el('p', 'error', generateError), el('p', 'hint', t('data.accessCodeUploadFailedSaved'))]),
      code,
      el(
        'div',
        'form-actions',
        button('secondary', t('data.accessCodeCopy'), () => {
          code.select();
          // clipboard 可能不存在（非安全來源）或被拒絕，兩種都要講，
          // 不能讓使用者以為複製好了。選取已經先做好，手動複製是後路。
          void (async () => {
            try {
              if (!navigator.clipboard) throw new Error('clipboard unavailable');
              await navigator.clipboard.writeText(existing);
              status.classList.remove('error');
              status.textContent = t('data.accessCodeCopied');
            } catch {
              status.classList.add('error');
              status.textContent = t('data.accessCodeCopyFailed');
            }
          })();
        }),
      ),
      status,
    );
    return section;
  }

  const error = el('p', 'error');
  const generate = button('primary', t('data.accessCodeGenerate'), () => {
    generate.disabled = true;
    generate.textContent = t('data.accessCodeGenerating');
    error.textContent = '';
    void app.accessCode
      .generate(app.data)
      .then(() => app.showData())
      .catch((reason: unknown) => {
        // 代碼已存本機、上傳失敗：重畫成已產生的樣子，錯誤寄放給重畫後那一段顯示，
        // 不能看起來像成功。
        if (app.accessCode.code() !== null) {
          accessCodeGenerateError = toMessage(reason);
          app.showData();
          return;
        }
        error.textContent = toMessage(reason);
        generate.disabled = false;
        generate.textContent = t('data.accessCodeGenerate');
      });
  });
  section.append(el('p', 'hint', t('data.accessCodeHint')), error, el('div', 'form-actions', generate));
  return section;
}

/** 手動備份：雲端再穩定也可能出事，匯出的 JSON 是不依賴任何人的後路。 */
function fileSection(app: App): HTMLElement {
  const status = el('p', 'status');

  const file = el('input', 'file-input');
  file.type = 'file';
  file.accept = 'application/json,.json';
  file.addEventListener('change', async () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    if (!confirm(t('data.importConfirm'))) return;
    try {
      app.importBackup(await chosen.text());
      // 匯入成功不另外報喜，直接跳回卡片頁——新資料出現在眼前就是回饋。
      app.showList();
    } catch (error) {
      status.textContent = t('data.importFailed', { reason: toMessage(error) });
      status.classList.add('error');
    }
  });

  const section = el('section', 'section');
  section.append(
    el('h2', 'section-title', t('data.fileTitle')),
    el('p', 'hint', t('data.fileHint')),
    el(
      'div',
      'data-actions',
      button('secondary', t('data.exportButton'), async () => {
        try {
          await download(
            app.exportBackup(),
            `jlpt-cards-${toDateKey(app.now())}.json`,
            'application/json',
          );
        } catch (error) {
          // 只有原生那條路（iOS 的分享單）丟得出東西來，網頁版走不到這裡。
          status.textContent = t('data.exportFailed', { reason: toMessage(error) });
          status.classList.add('error');
        }
      }),
      button('secondary', t('data.importButton'), () => file.click()),
    ),
    file,
    status,
  );
  return section;
}

function labelled(text: string, control: HTMLInputElement): HTMLElement {
  return el('label', 'labelled', el('span', 'label-text', text), control);
}
