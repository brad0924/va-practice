/**
 * 繁體中文。**這一份是唯一的來源**，`en.ts` 與 `ja.ts` 照它的型別走，
 * 少一條就編譯錯（見 ADR-0013）。
 *
 * key 用語意命名（`books.addButton`），不用中文原文——中文改字時不必動 code，
 * 而且同一句中文在不同語境可以翻成不同的字。
 *
 * 分區沿用檔案：`nav.*` 是六個畫面共用的導覽字，其餘各自對應一支檔案。
 *
 * 刻意不加 `as const`：加了之後值也會變成字面型別，`en.ts` 那句
 * `const en: typeof zhHant` 就會要求填一模一樣的中文，守門反而失效。
 * key 本身在物件字面值上本來就是字面型別，`Key` 不受影響。
 *
 * 沒有搬進來的中文只有三類，見票 03：註解、給 Gemini 讀的作業指示——`gemini-reading.ts` 的
 * `INSTRUCTIONS` 與問答票 06 加的 `gemini-fakes.ts` 的 `FAKE_INSTRUCTIONS`
 * （翻了會改變它的行為），以及 `HOME_BOOK_NAME`
 * （那是寫進使用者資料的字串，只留著認舊資料用；新產生的那本走 `books.homeName`）。
 */
export default {
  // ── 導覽：六個畫面互相跳的那幾顆鈕，也是各自的標題 ──────────────
  // 排列順序就是導覽的順序：複習 → 拼字 → 問答 → 卡片 → 資料 → 統計。
  'nav.review': '複習',
  'nav.spelling': '拼字',
  'nav.quiz': '問答',
  'nav.cards': '卡片',
  'nav.data': '資料',
  'nav.stats': '統計',
  'nav.add': '新增',

  // ── 單字本：資料畫面最上面那一區，加上 storage.ts 的三道約束 ──────
  'books.sectionTitle': '單字本',
  'books.addButton': '＋ 新增單字本',
  'books.goCreate': '去建立單字本',
  'books.empty': '還沒有單字本。',
  'books.cardCount': '{count} 張',
  'books.scopeCheckLabel': '複習「{name}」',
  // 同一顆勾在卡片列表上管的是**列表範圍**，不是複習範圍，因此另有一句。
  // 兩句不能共用：三組範圍各自獨立（見 CONTEXT.md），唸錯就是講反了那顆勾在做什麼。
  'books.listScopeCheckLabel': '在卡片列表顯示「{name}」',
  'books.rename': '改名',
  // 「匯入」是 CONTEXT.md 這一則的 _Avoid_ 項（會與備份的匯入混淆），改用詞彙表的正名。
  'books.importWords': '匯入單字',
  'books.delete': '刪除',
  'books.deleteConfirm': '確定刪除「{name}」？將一併刪除 {count} 張卡片與它們的複習進度，無法復原。',
  'books.imported': '已匯入 {count} 張',
  'books.importFailed': '匯入失敗：{reason}',
  'books.skippedHeading': '以下 {count} 個詞已存在，已跳過：',
  'books.skippedItem': '・{term}（{book}）',
  'books.unknownBook': '未知的單字本',
  'books.namePlaceholder': '例如：工作用日文',
  'books.confirmAdd': '新增',
  'books.cancel': '取消',
  'books.done': '完成',
  // 手機的卡片列表把「選哪幾本」與「管理哪幾本」放進同一張 sheet，這一句說明左邊那個勾管什麼。
  'books.sheetHint': '打勾的才會出現在卡片列表',
  'books.nameBlank': '單字本的名字不能是空白',
  'books.nameTaken': '已經有一本叫「{name}」了',
  'books.scopeEmpty': '至少要選一本單字本',
  'books.importTargetGone': '要匯進去的那本單字本已經不在了',
  // 詞條全域唯一撞到時的兩句。說得出在哪一本就講哪一本，講不出來才用下面那句；
  // 刻意不把「在哪一本」拼成一段插進去——其他語言的語序不同，拼起來會不通。
  'books.termTakenIn': '「{term}」已經在「{book}」裡了',
  'books.termTaken': '「{term}」已經在別的單字本裡了',
  // 收攏沒有歸屬的舊卡時，那一本的名字。產生的當下用當下的介面語言，
  // 之後它就是使用者資料，切語言不會跟著變（spec 決定十二）。
  'books.homeName': '我的單字',

  // ── 單字本範圍的開關（三個畫面共用那顆） ────────────────────────
  'filter.all': '全部',
  'filter.bookCount': '{count} 本',
  // 自成一列的那顆鈕上是一整句，不是「前綴 ＋ 範圍」兩段拼起來——
  // 其他語言的語序不同，拼起來會不通（票 03）。
  'filter.blockLabel': '單字本：{scope}',

  // ── 複習畫面 ────────────────────────────────────────────────
  'review.remaining': '剩餘 {count} 張',
  'review.ratingAgain': '再次',
  'review.ratingHard': '困難',
  'review.ratingGood': '好',
  'review.ratingEasy': '簡單',
  'review.showAnswer': '顯示答案',
  'review.edit': '編輯',
  'review.copy': '複製',
  'review.copied': '已複製',
  'review.speak': '🔊 朗讀',
  'review.speakLabel': '朗讀這個詞條',
  'review.doneTitle': '今日份完成',
  'review.doneNote': '到期的卡片都複習過了，明天再來。',
  'review.browseAll': '瀏覽全部卡片',
  'review.noBooksTitle': '還沒有單字本',
  'review.noBooksNote': '先建一本並加幾張卡，就可以開始複習。',
  'review.queueEmpty': '複習佇列已清空，沒有可評分的卡片',

  // ── 卡片列表 ────────────────────────────────────────────────
  // 手機的卡片列表零本時是一整塊空狀態（標題＋說明＋一顆鈕），因此比網頁版多一行標題。
  'list.noBooksTitle': '還沒有單字本',
  'list.noBooks': '還沒有任何單字本。卡片要先有一本才放得進去。',
  'list.searchPlaceholder': '搜尋詞條、讀音或釋義',
  'list.countMatched': '符合 {matched} 張，共 {total} 張',
  'list.countAll': '共 {total} 張',
  'list.sortAsc': '到期 ↑',
  'list.sortDesc': '到期 ↓',
  'list.sortLabelAsc': '切換到期排序方向，目前最急的在前',
  'list.sortLabelDesc': '切換到期排序方向，目前最不急的在前',
  // 六個時間桶的標籤。`key`（'new'、'now'…）不是介面文字，留在 list-view.ts。
  'list.bucketNew': '新',
  'list.bucketNow': '現在',
  'list.bucketToday': '<24小時',
  'list.bucketTomorrow': '明天',
  'list.bucketWeek': '<1週',
  'list.bucketFuture': '未來',

  // ── 統計畫面 ────────────────────────────────────────────────
  'stats.noBooks': '還沒有任何單字本，沒有東西可以統計。',
  'stats.overview': '現況',
  'stats.totalCards': '卡片總數',
  'stats.reviewed': '已複習過',
  'stats.avgInterval': '平均間隔（天）',
  'stats.dueDistribution': '到期分佈',
  'stats.easeDistribution': '熟練度分佈',
  'stats.newCard': '新卡',
  'stats.easeTag': '倍數 {ease}',
  'stats.modalTitle': '{title}，共 {count} 張',
  // 熟練度六段。中間四段是數字區間，各語言長一樣，仍然列進來讓六段寫法一致。
  'stats.easeFloor': '下限',
  'stats.easeLow': '1.31–1.7',
  'stats.easeMidLow': '1.7–2.1',
  'stats.easeMidHigh': '2.1–2.5',
  'stats.easeSteady': '2.5 附近',
  'stats.easeHigh': '2.5 以上',

  // ── 編輯卡片 ────────────────────────────────────────────────
  'editor.cancel': '取消',
  'editor.titleNew': '新增卡片',
  'editor.titleEdit': '編輯卡片',
  'editor.labelBook': '單字本',
  'editor.labelTerm': '詞條',
  'editor.labelReading': '讀音',
  // 一格讀音輸入框唸出來的那句話。整區只唸「讀音」的話，五格聽起來一模一樣。
  'editor.readingOf': '{kanji}的讀音',
  'editor.labelPreview': '預覽',
  'editor.labelMeaning': '釋義',
  'editor.termPlaceholder': '焦がす',
  'editor.meaningPlaceholder': '燒焦',
  'editor.noKanji': '這個詞沒有漢字',
  // 要編的那張卡已經不在了（在別處被刪掉、或直接開了一個舊網址）。只有手機版走得到。
  'editor.cardGoneTitle': '找不到這張卡',
  'editor.cardGone': '它可能已經被刪掉了。',
  'editor.mergeLabel': '把{left}和{right}合併',
  'editor.splitLabel': '把{left}和{right}拆開',
  'editor.blankFields': '詞條、讀音與釋義都要填。',
  // 讀音的錯可能一次好幾條，串成一行時的分隔符。標點跟著語言走。
  'editor.errorSeparator': '；',
  'editor.saved': '已加入『{term}』',
  'editor.save': '儲存',
  'editor.saveAndContinue': '儲存並繼續',
  'editor.deleteCard': '刪除這張卡',
  'editor.deleteConfirm': '確定刪除「{meaning}」這張卡？此動作無法復原。',
  'editor.noteAsking': '詢問中…',
  'editor.noteRetrying': '重試中（第 {attempt} 次）…',
  'editor.noteFilled': '讀音由 AI 填入，請確認',
  'editor.noteFailed': '自動填讀音失敗：{reason}',

  // ── 資料畫面：介面語言那一區 ──────────────────────────────────
  'data.langTitle': '介面語言',
  // 四個選項裡唯一進翻譯檔的一條：「系統預設」沒有自稱，只能跟著當前介面語言變。
  // 其餘三個是各自語言的自稱（繁體中文／English／日本語），**刻意不隨介面語言變**，
  // 寫死在 data-view.ts 裡（spec 決定十）。
  'data.langSystem': '系統預設',
  // 立場與每日提醒那句一模一樣（語言同樣不進雲端、不進備份檔），措辭照抄不另外發明。
  'data.langHint': '這個選擇只影響這台裝置，不會上傳雲端，也不會出現在匯出的備份檔裡。',

  // ── 資料畫面：雲端備份那一區 ──────────────────────────────────
  'data.cloudTitle': '雲端備份',
  'data.cloudHint':
    '輸入自取的暱稱與密碼，進度就會自動備份到雲端；換裝置輸入同一組就接得回來。' +
    '密碼同時用來加密內容，沒有人能幫你重設，遺失後雲端那份就再也讀不出來。' +
    '請用下面的「手動備份」另外匯出一份檔案，那是唯一不需要密碼就打得開的後路。',
  'data.signedInAs': '已登入：{nickname}。複習進度會自動備份，換裝置輸入同一組暱稱與密碼就接得回來。',
  // 「這台拒絕過」那個狀態專用的兩句。畫成「已登入」會是謊話——暱稱與密碼確實還在
  // （Keychain 那一筆刻意不刪），但這台裝置並沒有在備份。這條反悔的路不留的話，
  // 使用者想改主意就得重新輸入密碼，那正是這整個功能存在的理由（票 14）。
  'data.declinedHint':
    '這台裝置記得雲端備份的暱稱，但你選過不要在這台接回來，因此進度目前沒有備份到雲端。' +
    '按下面那顆鈕就接回來，不必重新輸入密碼。',
  'data.pullNow': '接回雲端備份（暱稱 {nickname}）',
  'data.changePasswordTitle': '換密碼',
  'data.changeHint': '換密碼後，其他還在用舊密碼的裝置會被擋下來，需要各自重新輸入新密碼才能繼續備份。',
  'data.stopBackup': '停止備份',
  'data.stopConfirm': '停止後不再備份到雲端，卡片與進度會完整留在這台裝置。確定要停止？',
  // 手機版專用的第二條。**網頁版繼續用上面那條，一個字不動**——兩邊按下去的後果不一樣。
  // iOS 上暱稱與密碼存在 Keychain，而那一筆標記為可同步：刪掉它會經 iCloud 鑰匙圈帶到
  // 使用者所有的裝置。`public/privacy.html` 就是這樣寫的，那一句是承諾，不是說明。
  // 後果比網頁版大，因此按下去之前要多講一句（票 18）。
  'data.stopConfirmNative':
    '停止後不再備份到雲端，卡片與進度會完整留在這台裝置。' +
    '這台記著的暱稱與密碼會一併刪除；若你開啟了 iCloud 鑰匙圈，其他裝置上那一份也會一起移除。' +
    '之後要接回來得重新輸入密碼。確定要停止？',
  // 「這台停了」那一格的第二列。點進去就是登入子畫面——打一組新的送出去，`signIn()` 會把
  // Keychain 那一筆蓋掉，因此不必另做一個刪除動作（票 18）。
  // **寫「暱稱」不寫「帳號」**：`CONTEXT.md` 把「帳號」列為暱稱的避用詞（`docs/glossary.md`
  // 的英文欄同樣劃掉 Account）。這支 app 不必註冊，講「帳號」會讓人以為背後有一套帳號系統。
  'data.switchNickname': '改用別的暱稱',
  'data.nickname': '暱稱',
  'data.password': '密碼',
  'data.newPassword': '新密碼',
  'data.signIn': '登入',
  'data.connecting': '連線中…',
  'data.updatePassword': '更新密碼',
  'data.passwordUpdated': '密碼已更新。其他裝置要重新輸入新密碼才能繼續備份。',

  // ── 資料畫面：Gemini 金鑰那一區 ───────────────────────────────
  'data.geminiTitle': 'Gemini API 金鑰',
  'data.geminiHint':
    '到 Google AI Studio（aistudio.google.com/apikey）建立金鑰，' +
    '並確認該專案沒有啟用計費——一旦啟用，免費額度就會消失，之後每次呼叫都從第一個字開始計費。' +
    '金鑰只留在這台裝置，不會上傳雲端，也不會出現在匯出的備份檔裡。',
  'data.geminiSet': '已設定。要換一把金鑰的話，先按清除再貼上新的。',
  'data.geminiClear': '清除金鑰',
  'data.geminiLabel': '金鑰',
  'data.geminiSave': '儲存金鑰',

  // ── 資料畫面：存取代碼那一區 ──────────────────────────────────
  'data.accessCodeTitle': '存取代碼',
  'data.accessCodeHint':
    '產生一組代碼貼給外部助理，它就能用代碼拿到整份資料幫你新增卡片，不必給它暱稱密碼。' +
    '代碼等同整份資料的鑰匙：拿到代碼的人能讀全部卡片與進度，也能整份覆寫，請只給你信任的助理。',
  'data.accessCodeGenerate': '產生代碼',
  'data.accessCodeGenerating': '產生中…',
  'data.accessCodeCopy': '複製代碼',
  'data.accessCodeCopied': '已複製',
  'data.accessCodeCopyFailed': '複製失敗，請手動選取複製',
  'data.accessCodeUploadFailedSaved': '代碼已存好在這台裝置，上傳失敗的那份之後會自動補傳。',

  // ── 資料畫面：每日提醒那一區 ──────────────────────────────────
  'data.reminderTitle': '每日提醒',
  'data.reminderToggle': '每天提醒我，',
  'data.reminderTime': '提醒時間',
  // 手機版把那句話拆成分組清單的兩列，於是各自要一句讀得完的話（票 19）。上面那兩條
  // 是為了「每天提醒我，提醒時間 08:00」那一整句寫的——結尾的逗號、以及英文那份只有
  // 一個 `at`，拆成兩列之後都讀不通。網頁版仍然讀上面那兩條，因此不動它們。
  'data.reminderSwitch': '每天提醒我',
  'data.reminderWhen': '提醒時間',
  'data.reminderHint':
    '有卡到期的日子才會叫你，一張都沒有就不吵；當天複習完之後，那天剩下的提醒也不會再出現。' +
    '這個開關只影響這台裝置，不會上傳雲端，也不會出現在匯出的備份檔裡。',
  // `{app}` 是 iOS 設定 app 裡的項目名，也就是主畫面圖示底下那行字（短名）。
  'data.reminderDenied': '通知權限是關的，提醒送不出來。請到「設定 → {app} → 通知」允許通知後，再回來打開這個開關。',

  // ── 資料畫面：手動備份那一區 ──────────────────────────────────
  'data.fileTitle': '手動備份',
  'data.fileHint': '匯出後可在另一台裝置匯入，用來備份或搬家。',
  'data.exportButton': '匯出備份',
  'data.importButton': '匯入備份',
  'data.importConfirm': '匯入會整份覆蓋目前的卡片與進度，且無法復原。確定要繼續？',
  'data.exportFailed': '匯出失敗：{reason}',
  'data.importFailed': '匯入失敗：{reason}',

  // ── 雲端備份模組自己說的話 ────────────────────────────────────
  // 換新裝置時密碼會自己跟著走（存在 Keychain，經 iCloud 鑰匙圈帶過去），但「要不要接」
  // 不跟著走——每一台裝置各答一次。這一句問在畫面建立之前，因此三件事都得講明：
  // 這台記得誰、按下去會發生什麼、不接的話東西還在不在（票 14）。
  'cloud.pullConfirm':
    '這台裝置記得雲端備份的暱稱 {nickname}。\n\n' +
    '要現在把雲端上的卡片與複習進度接回這台裝置嗎？\n' +
    '選「取消」的話這台會從空的開始，雲端那份不受影響，之後可以在「資料」畫面接回來。',
  // 上面那一句在 React Native 上是 `Alert.alert` 的內文，而那支 API 的標題與按鈕文字
  // 都得自己給（網頁版的 `confirm()` 是系統自己配 OK／取消，用不到這三條）。
  'cloud.pullTitle': '雲端備份',
  'cloud.pullAccept': '接回來',
  'cloud.pullDecline': '取消',

  // ── 登入時那兩個問句（`ADR-0020`） ──────────────────────────
  //
  // 登入不比新舊：雲端已經有備份就一律以那份為準。兩個問句因此各守一種情況——
  // 雲端有東西而內容不同時問「要不要被它蓋掉」，雲端還空著時問「拿什麼建立備份」。
  //
  // 兩句都不出現「同步」：那是〈雲端備份〉的避用詞（`CONTEXT.md`）。
  'cloud.replaceTitle': '以雲端那份為準',
  // 「無法復原」與「先取消去匯出」缺一不可。後者是這個決定唯一拿掉的能力的退路：
  // 停止備份之後離線改的東西，不能再靠重新登入帶上雲端（`ADR-0020` 的 Consequences）。
  'cloud.replaceConfirm':
    '雲端上「{nickname}」的備份會整份蓋掉這台裝置目前的卡片與進度，且無法復原。' +
    '想留住這台這份，請先取消，到「資料」畫面匯出備份檔。確定要繼續？',
  'cloud.replaceAccept': '繼續',
  'cloud.firstBackupTitle': '「{nickname}」還沒有雲端備份',
  'cloud.firstBackupBody':
    '要用這台裝置目前的卡片與進度建立備份，還是清空這台、從頭開始？清空無法復原。',
  'cloud.firstBackupUseLocal': '用這台的資料',
  'cloud.firstBackupBlank': '清空，重新開始',
  // 兩個問句共用這一顆。同一個動作在同一個功能裡不該有兩種叫法。
  'cloud.cancel': '取消',
  // 程式無法分辨「密碼打錯」與「這個暱稱被別人用了」——兩者的正確反應都是不要動雲端
  // 那份，所以不必分辨，一律講這一句。
  'cloud.wrongPassword': '暱稱或密碼不對',
  // 三句話缺一不可：超過的是什麼、改用什麼、以及本機到底有沒有事。最後一句最重要——
  // 不講的話，使用者會以為自己的卡出事了（`cloud-backup.test.ts` 有一條測試釘著它）。
  'cloud.tooLarge':
    '卡片數量已超過雲端備份的上限，這次沒有上傳。請到「資料」的手動備份匯出成檔案保存。本機的卡片與進度完全不受影響。',
  'cloud.offlineNote': '進度還沒上傳，恢復連線後會自動補上',
  'cloud.readFailed': '讀取雲端失敗（{status}）',
  'cloud.writeFailed': '寫入雲端失敗（{status}）',
  'cloud.noTimestamp': '雲端沒有回覆時間戳',
  'accessCode.rejected': '存取代碼被雲端拒絕，資料沒有上傳',
  'cloud.credentialsRequired': '暱稱與密碼都要填。',
  'cloud.newPasswordRequired': '新密碼要填。',
  'cloud.notSignedIn': '尚未登入，無法換密碼。',

  // ── 資料存取：格式壞掉時說得出壞在哪 ─────────────────────────
  'storage.invalidJson': '這不是有效的 JSON 檔：{reason}',
  'storage.corrupted': '本機儲存的資料已毀損，無法讀取：{reason}',
  'storage.notObject': '內容不是一個物件',
  'storage.noCards': '找不到卡片清單',
  'storage.bookNotObject': '第 {index} 本單字本不是一個物件',
  'storage.bookMissingField': '第 {index} 本單字本缺少 {field} 欄位',
  'storage.cardNotObject': '第 {index} 張卡不是一個物件',
  'storage.cardMissingField': '第 {index} 張卡缺少 {field} 欄位',

  // ── 讀音：儲存前的檢查與預填收不收 ───────────────────────────
  'reading.cellsRequired': '{kanji} 這串漢字的讀音每一格都要填',
  'reading.kanaRequired': '{kanji} 的讀音要填假名',
  'reading.prefillMismatch': 'AI 給的讀音對不上這個詞條',
  'reading.unknownReason': '未知原因',

  // ── 問 Gemini 讀音時的各種失敗 ───────────────────────────────
  'gemini.timeout': '等超過 {seconds} 秒沒有回覆',
  'gemini.offline': '連不上 Gemini',
  // 額度用完（429）。**這句話刻意什麼都不解釋**：iOS 使用者用的是共用額度，講清楚成因
  // 只是讓他知道自己無能為力（spec 決定十三）。key 照成因命名、句子照使用者能做的事寫，
  // 兩者不同步是刻意的。網頁版走 `gemini.httpError`，那句話對自備金鑰的人仍然成立。
  'gemini.quotaExhausted': '暫時無法使用，稍後再試',
  // 同一句話兩條 key，差別只在挖不挖得到 Google 附的原因。「沒有附原因」刻意寫進句子裡
  // 而不是當參數代進去——那是我們自己的字，當參數就等於在丟出錯誤的當下被凍成某一種
  // 語言（票 05）。`{reason}` 那條代進去的是 Google 回的英文，語言本來就不歸我們管。
  'gemini.httpError': 'Gemini 回了 {status}：{reason}',
  'gemini.httpErrorNoReason': 'Gemini 回了 {status}：沒有附原因',
  'gemini.unreadable': '讀不懂 Gemini 的回覆',
  'gemini.emptyReply': 'Gemini 沒有回覆內容',
  'gemini.notJson': 'Gemini 回的不是 JSON',

  // ── 拼字 ──────────────────────────────────────────────────────
  'spelling.roundOver': '這一輪已經結束，沒有可以結算的題目',
  // 一題收尾時格子底下那一行。三種收尾各有自己的名字，不必靠辨色分辨（票 03 決定 8）。
  // 三條同一個形狀、都吃 {points}：拼錯與逾時的分數必定是 0，但那條規則歸 `spelling.ts` 管，
  // 寫死在句子裡等於在翻譯檔裡再抄一份，改了那邊這裡不會跟著動。
  'spelling.settledCorrect': '拼對了 · {points} 分',
  'spelling.settledWrong': '拼錯了 · {points} 分',
  'spelling.settledTimeout': '時間到 · {points} 分',

  // 挑到的那幾本一題都出不了時的那一句。空的單字本與「卡都有漢字卻沒標讀音」共用這一句，
  // 不另寫一種提示（spec 決定 17）。
  'spelling.noCards': '挑到的單字本出不了題：裡面沒有卡，或卡都有漢字卻沒標讀音。換幾本再開始。',
  'spelling.noBooksTitle': '還沒有單字本',
  'spelling.noBooksNote': '先建一本並加幾張卡，就可以開始拼字。',

  // 答題中途收工的那一顆（票 05 決定 1）。
  'spelling.quit': '結束',

  // 成績頁（票 05）。頂上三格各是一個數字加一個標籤——三個數字擺在一起時，
  // 沒有標籤就得猜「6.3」是分還是秒。
  //
  // 「9 / 12」走參數而不是字串拼接：中文與日文的數字位置跟英文不一樣，拼接會在
  // 某一種語言下讀不通（票 07 決定 4）。
  'spelling.correctRatio': '{correct} / {total}',
  'spelling.correctLabel': '拼對',
  'spelling.pointsLabel': '總分',
  'spelling.averageLabel': '平均',

  // 逐格對照的兩排。兩排上下對齊，標籤因此要短。
  'spelling.yourTry': '你拼的',
  'spelling.answer': '正解',

  // 一張都沒拼錯時主體那一句。不留空白（票 05 決定 7）。
  'spelling.noMistakes': '這一輪全部拼對，沒有要對照的。',
  // 一題都還沒拼就按「結束」時改印這一句。頂上已經是 `0 / 0`，再說全部拼對就互相打架
  // （問答票 03 時維護者選定兩頁一起改）。
  'spelling.nothingAnswered': '這一輪還沒拼任何一題。',

  'spelling.again': '再一輪',
  // 答題頁與成績頁上改了標題列的單字本膠囊、收起選單時問的那一句（`web-tab-bar/02` 決定 6）。
  // 兩頁共用一句：答題途中是「已經答的題不計」，成績頁上是「那份成績不見」，講的都是這一輪留不下來。
  'spelling.switchBooksConfirm': '換單字本會用新挑的本重開一輪，這一輪的成績不會留下。確定要換？',

  // ── 問答 ──────────────────────────────────────────────────────
  'quiz.roundOver': '這一輪已經結束，沒有可以結算的題目',

  'quiz.noBooksTitle': '還沒有單字本',
  'quiz.noBooksNote': '先建一本並加幾張卡，就可以開始問答。',

  // 一題都出不了時整頁換成的那一句說明（票 02 時是整頁，票 04 起改印在挑書頁上，
  // `web-tab-bar/02` 拿掉挑書頁之後又回到整頁）。
  // 不借拼字那句 `spelling.noCards`：那句講的是「沒標讀音」，而讀音不是問答的出題條件。
  //
  // 說明分三種（票 06 待決 3）：原本兩種原因共用一句，票 06 起「湊不出四個釋義」會先請
  // Gemini 補假釋義，補不成才走到這一句，因此要分開講——沒金鑰的人要知道有這條路，
  // 有金鑰的人要知道不是自己卡不夠。Gemini 的錯誤原文刻意不印。
  'quiz.noCardsNote': '挑到的單字本出不了題：裡面沒有寫了釋義的卡。換幾本，或多加幾張卡再開始。',
  'quiz.noKeyNote':
    '整個 app 的卡湊不出四個不同的釋義。多加幾張卡，或到「資料」設好 Gemini 金鑰，讓 Gemini 編幾個錯誤的選項補上。',
  'quiz.fakesFailedNote': '整個 app 的卡湊不出四個不同的釋義，這次請 Gemini 補選項沒有成功。稍後再試，或多加幾張卡。',
  // 等 Gemini 補選項的那一頁（票 06）。碼表要等第一題出現才開始跑。
  'quiz.preparing': '正在請 Gemini 補選項…',

  // 答題中途收工的那一顆，比照拼字。
  'quiz.quit': '結束',

  // 答完那一刻詞條底下那一行（票 07），比照 `spelling.settled*`：三條都吃 {points}，
  // 答錯與逾時必定是 0 分，但那條規則歸 `quiz.ts` 管，不寫死在句子裡。
  // 不借拼字那三條：拼字講「拼對」，這裡是「答對」。逾時寫「逾時」，與 `quiz.timedOut` 一致。
  'quiz.settledCorrect': '答對了 · {points} 分',
  'quiz.settledWrong': '答錯了 · {points} 分',
  'quiz.settledTimeout': '逾時 · {points} 分',

  // 成績頁頂上三格（spec 實作決定八）。與拼字那三格同一種寫法，但拼字寫的是「拼對」，
  // 這裡是「答對」，因此各自一組 key。
  'quiz.correctRatio': '{correct} / {total}',
  'quiz.correctLabel': '答對',
  'quiz.pointsLabel': '總分',
  'quiz.averageLabel': '平均',

  // 沒答對的清單裡，逾時那一列把這兩個字印在「使用者點的釋義」那個位置（spec 實作決定八）。
  // 中文不借拼字答題頁那句「時間到」，用票與 spec 點名的「逾時」。英日兩份沿用拼字那句
  // （`Time's up`／`時間切れ`）：要的只是與「點錯」分得出來，那兩個字已經做到。
  'quiz.timedOut': '逾時',
  // 一題都沒錯時主體那一句，比照 `spelling.noMistakes`：不留一塊空白。
  'quiz.noMistakes': '這一輪全部答對，沒有要回頭記的。',
  // 一題都還沒答就按「結束」時改印這一句，理由同 `spelling.nothingAnswered`。
  'quiz.nothingAnswered': '這一輪還沒答任何一題。',

  'quiz.again': '再一輪',
  // 理由同 `spelling.switchBooksConfirm`。
  'quiz.switchBooksConfirm': '換單字本會用新挑的本重開一輪，這一輪的成績不會留下。確定要換？',

  // ── 每日提醒推到鎖定畫面上的那一則 ───────────────────────────
  'reminder.title': '該複習了',
  'reminder.body': '今天有 {count} 張到期',

  // ── 存完留在原地時那一則回饋 ──────────────────────────────────
  'toast.close': '關閉',
};
