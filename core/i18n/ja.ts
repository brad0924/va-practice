/**
 * 日本語。 型別釘住要跟 `zh-Hant.ts` 一致——少一條、多一條都編譯錯，
 * 而 `build` 與 `typecheck` 都會跑 `tsc --noEmit`，因此漏譯在建置時就擋下來。
 *
 * 刻意不寫成 `{ ...zhHant, ... }`：那樣漏填一條會靜靜掉回中文，
 * 「少一條就編譯錯」的守門就失效了。
 *
 * 領域概念照 `docs/glossary.md` 的日本語欄，**`CONTEXT.md` 的 `_Avoid_` 一併遵守**。
 * 最常踩到的是〈雲端備份〉的「同步」：那個詞會讓人誤以為兩邊的進度被逐張合併，
 * 因此這一份全檔一個「同期」都沒有，一律講「バックアップ」（票 `cloud-backup/06`）。
 *
 * > 這裡本來寫著「避用欄只管英文，中文那份的『同步』在這裡照樣是『同期』」。
 * > 那句話與 `zh-Hant.ts` 一起違反了詞彙表，兩邊在票 `cloud-backup/06` 一起收掉。
 *
 * 標點與數量詞照日文習慣（票 06）：讀點「、」、句點「。」、括號「（）」與「」，
 * 中文那份的全形逗號一個都不留；數字與量詞之間不空格，カード論「枚」、単語帳論「冊」。
 */
import type zhHant from './zh-Hant';

// 領域概念照 `docs/glossary.md` 的日本語欄。
const ja: typeof zhHant = {
  'nav.review': '復習',
  'nav.spelling': 'スペル',
  'nav.quiz': 'クイズ',
  'nav.cards': 'カード',
  'nav.data': 'データ',
  'nav.stats': '統計',
  'nav.add': '追加',
  'books.sectionTitle': '単語帳',
  'books.addButton': '＋ 単語帳を追加',
  'books.goCreate': '単語帳をつくる',
  'books.empty': '単語帳がまだありません。',
  'books.cardCount': '{count}枚',
  'books.scopeCheckLabel': '「{name}」を復習する',
  'books.listScopeCheckLabel': 'カード一覧に「{name}」を表示',
  'books.rename': '名前を変更',
  'books.importWords': '単語の取り込み',
  'books.delete': '削除',
  'books.deleteConfirm':
    '「{name}」を削除しますか？中の{count}枚のカードと復習の進捗もまとめて削除され、元に戻せません。',
  'books.imported': '{count}枚を取り込みました',
  'books.importFailed': '単語の取り込みに失敗しました：{reason}',
  'books.skippedHeading': '次の{count}件はすでにあるため、スキップしました：',
  'books.skippedItem': '・{term}（{book}）',
  'books.unknownBook': '不明な単語帳',
  'books.namePlaceholder': '例：仕事の日本語',
  'books.confirmAdd': '追加',
  'books.cancel': 'キャンセル',
  'books.done': '完了',
  'books.sheetHint': 'チェックした単語帳だけがカード一覧に出ます',
  'books.nameBlank': '単語帳の名前は空にできません',
  'books.nameTaken': '「{name}」という単語帳がすでにあります',
  'books.scopeEmpty': '単語帳を少なくとも1冊選んでください',
  'books.importTargetGone': '取り込み先の単語帳がもうありません',
  'books.termTakenIn': '「{term}」はすでに「{book}」にあります',
  'books.termTaken': '「{term}」はすでに別の単語帳にあります',
  'books.homeName': 'わたしの単語',
  'filter.all': 'すべて',
  'filter.bookCount': '{count}冊',
  'filter.blockLabel': '単語帳：{scope}',
  'review.remaining': '残り{count}枚',
  'review.ratingAgain': 'もう一度',
  'review.ratingHard': '難しい',
  'review.ratingGood': '普通',
  'review.ratingEasy': '簡単',
  'review.showAnswer': '答えを見る',
  'review.edit': '編集',
  'review.copy': 'コピー',
  'review.copied': 'コピーしました',
  'review.speak': '🔊 読み上げ',
  'review.speakLabel': 'この見出し語を読み上げる',
  'review.doneTitle': '今日の分は完了',
  'review.doneNote': '期日のカードはすべて復習しました。また明日。',
  'review.browseAll': 'すべてのカードを見る',
  'review.noBooksTitle': '単語帳がまだありません',
  'review.noBooksNote': '1冊つくってカードを何枚か追加すれば、復習を始められます。',
  'review.queueEmpty': '復習キューが空になり、評価できるカードがありません',
  'list.noBooksTitle': '単語帳がまだありません',
  'list.noBooks': '単語帳がまだありません。カードは単語帳がないと入れられません。',
  'list.searchPlaceholder': '見出し語・読み・意味を検索',
  'list.countMatched': '{total}枚中{matched}枚が一致',
  'list.countAll': '全{total}枚',
  'list.sortAsc': '期日 ↑',
  'list.sortDesc': '期日 ↓',
  'list.sortLabelAsc': '期日ソートの向きを切り替える。今は期日が近い順',
  'list.sortLabelDesc': '期日ソートの向きを切り替える。今は期日が遠い順',
  'list.bucketNew': '新規',
  'list.bucketNow': '今',
  'list.bucketToday': '24時間以内',
  'list.bucketTomorrow': '明日',
  'list.bucketWeek': '1週間以内',
  'list.bucketFuture': 'それ以降',
  'stats.noBooks': '単語帳がまだないため、集計するものがありません。',
  'stats.overview': '現状',
  'stats.totalCards': 'カード総数',
  'stats.reviewed': '復習済み',
  'stats.avgInterval': '平均間隔（日）',
  'stats.dueDistribution': '期日の分布',
  'stats.easeDistribution': '易しさの分布',
  'stats.newCard': '新規カード',
  'stats.easeTag': '易しさ{ease}',
  'stats.modalTitle': '{title}（全{count}枚）',
  'stats.easeFloor': '下限',
  'stats.easeLow': '1.31–1.7',
  'stats.easeMidLow': '1.7–2.1',
  'stats.easeMidHigh': '2.1–2.5',
  'stats.easeSteady': '2.5前後',
  'stats.easeHigh': '2.5以上',
  'editor.cancel': 'キャンセル',
  'editor.titleNew': 'カードを追加',
  'editor.titleEdit': 'カードを編集',
  'editor.labelBook': '単語帳',
  'editor.labelTerm': '見出し語',
  'editor.labelReading': '読み',
  'editor.readingOf': '{kanji}の読み',
  'editor.labelPreview': 'プレビュー',
  'editor.labelMeaning': '意味',
  'editor.termPlaceholder': '焦がす',
  'editor.meaningPlaceholder': '焼いて黒くする',
  'editor.noKanji': 'この語に漢字はありません',
  'editor.cardGoneTitle': 'カードが見つかりません',
  'editor.cardGone': '削除された可能性があります。',
  'editor.mergeLabel': '{left}と{right}を結合',
  'editor.splitLabel': '{left}と{right}を分割',
  'editor.blankFields': '見出し語・読み・意味はすべて入力してください。',
  'editor.errorSeparator': '、',
  'editor.saved': '「{term}」を追加しました',
  'editor.save': '保存',
  'editor.saveAndContinue': '保存して続ける',
  'editor.deleteCard': 'このカードを削除',
  'editor.deleteConfirm': '「{meaning}」のカードを削除しますか？この操作は元に戻せません。',
  'editor.noteAsking': '問い合わせ中…',
  'editor.noteRetrying': '再試行中（{attempt} 回目）…',
  'editor.noteFilled': '読みは AI が入力しました。確認してください',
  'editor.noteFailed': '読みの下書き入力に失敗しました：{reason}',
  'data.langTitle': '表示言語',
  'data.langSystem': 'システムに合わせる',
  'data.langHint':
    'この設定はこの端末にだけ適用され、クラウドにはアップロードされず、書き出したバックアップファイルにも入りません。',
  'data.cloudTitle': 'クラウドバックアップ',
  'data.cloudHint':
    '好きなニックネームとパスワードを入力すると、進捗が自動でクラウドにバックアップされます。別の端末で同じ組み合わせを入力すれば引き継げます。' +
    'パスワードは中身の暗号化にも使われます。再設定はだれにもできず、忘れるとクラウドにあるほうは二度と読み出せません。' +
    '下の「手動バックアップ」でファイルも書き出しておいてください。パスワードなしで開ける道はそれだけです。',
  'data.signedInAs':
    '{nickname} でログイン中。復習の進捗は自動でバックアップされます。別の端末で同じニックネームとパスワードを入力すれば引き継げます。',
  'data.declinedHint':
    'この端末はクラウドバックアップのニックネームを覚えていますが、ここでは引き継がないことを選んだため、進捗はクラウドにバックアップされていません。' +
    '下のボタンを押せば引き継げます。パスワードの入力は要りません。',
  'data.pullNow': 'クラウドバックアップを引き継ぐ（{nickname}）',
  'data.changePasswordTitle': 'パスワードの変更',
  'data.changeHint':
    'パスワードを変更すると、古いパスワードのままの端末は弾かれます。バックアップを続けるには、それぞれで新しいパスワードを入力し直す必要があります。',
  'data.stopBackup': 'バックアップを停止',
  'data.stopConfirm':
    '停止するとクラウドへのバックアップは行われません。カードと進捗はこの端末にそのまま残ります。停止しますか？',
  'data.stopConfirmNative':
    '停止するとクラウドへのバックアップは行われません。カードと進捗はこの端末にそのまま残ります。' +
    'この端末が覚えているニックネームとパスワードも削除されます。iCloudキーチェーンを有効にしている場合は、ほかの端末にある分も一緒に削除されます。' +
    'あとで引き継ぐには、パスワードを入力し直す必要があります。停止しますか？',
  'data.switchNickname': '別のニックネームを使う',
  'data.nickname': 'ニックネーム',
  'data.password': 'パスワード',
  'data.newPassword': '新しいパスワード',
  'data.signIn': 'ログイン',
  'data.connecting': '接続中…',
  'data.updatePassword': 'パスワードを更新',
  'data.passwordUpdated':
    'パスワードを更新しました。ほかの端末では、新しいパスワードを入力し直すまでバックアップできません。',
  'data.geminiTitle': 'Gemini API キー',
  'data.geminiHint':
    'Google AI Studio（aistudio.google.com/apikey）でキーを作成し、' +
    'そのプロジェクトで課金が有効になっていないことを確認してください。有効にすると無料枠がなくなり、以降は呼び出しのたびに最初の一文字から課金されます。' +
    'キーはこの端末にだけ残り、クラウドにはアップロードされず、書き出したバックアップファイルにも入りません。',
  'data.geminiSet': '設定済みです。別のキーに変えるときは、いったん消去してから新しいキーを貼り付けてください。',
  'data.geminiClear': 'キーを消去',
  'data.geminiLabel': 'キー',
  'data.geminiSave': 'キーを保存',

  'data.accessCodeTitle': 'アクセスコード',
  'data.accessCodeHint':
    'コードを生成して外部のアシスタントに渡すと、ニックネームとパスワードなしでデータ全体を取得し、' +
    'カードを追加できます。コードはデータ全体の鍵と同じです。持っている人は全てのカードと進捗を読めて、' +
    '全体を上書きもできるので、信頼できるアシスタントにだけ渡してください。',
  'data.accessCodeGenerate': 'コードを生成',
  'data.accessCodeGenerating': '生成中…',
  'data.accessCodeCopy': 'コードをコピー',
  'data.accessCodeCopied': 'コピーしました',
  'data.accessCodeCopyFailed': 'コピーに失敗しました。手動で選択してコピーしてください',
  'data.accessCodeUploadFailedSaved': 'コードはこの端末に保存済みです。失敗したアップロードは後で自動的に再送されます。',
  'data.reminderTitle': '毎日のリマインド',
  'data.reminderToggle': '毎日リマインドする、',
  'data.reminderTime': '通知時刻',
  // 手機版分組清單那兩列的標籤。時刻那條與上面同字是刻意的——日文這邊讀不通的是
  // `data.reminderToggle` 結尾那個逗號（票 19）。為什麼不直接改上面兩條，
  // 見 `zh-Hant.ts` 同一處。
  'data.reminderSwitch': '毎日リマインドする',
  'data.reminderWhen': '通知時刻',
  'data.reminderHint':
    '期日のカードがある日だけ通知します。1枚もない日は通知しません。その日の復習を終えたあとは、残りのリマインドも届きません。' +
    'この設定はこの端末にだけ適用され、クラウドにはアップロードされず、書き出したバックアップファイルにも入りません。',
  'data.reminderDenied':
    '通知が許可されていないため、リマインドを送れません。「設定 → {app} → 通知」で通知を許可してから、このスイッチをオンにしてください。',
  'data.fileTitle': '手動バックアップ',
  'data.fileHint': '書き出したファイルは別の端末で読み込めます。保存用にも、引っ越しにも使えます。',
  'data.exportButton': 'バックアップを書き出す',
  'data.importButton': 'バックアップを読み込む',
  'data.importConfirm':
    '読み込むと現在のカードと進捗はすべて上書きされ、元に戻せません。続けますか？',
  'data.exportFailed': '書き出しに失敗しました：{reason}',
  'data.importFailed': '読み込みに失敗しました：{reason}',
  'cloud.pullConfirm':
    'この端末はクラウドバックアップのニックネーム {nickname} を覚えています。\n\n' +
    'クラウドにあるカードと復習の進捗を、いまこの端末に引き継ぎますか？\n' +
    '「キャンセル」を選ぶとこの端末は空の状態から始まります。クラウドのほうはそのまま残り、あとで「データ」画面から引き継げます。',
  // 上の一文は React Native では `Alert.alert` の本文で、タイトルとボタンの文言は
  // 自分で渡す必要がある（ウェブ版の `confirm()` は OK／キャンセルを自前で用意する）。
  'cloud.pullTitle': 'クラウドバックアップ',
  'cloud.pullAccept': '引き継ぐ',
  'cloud.pullDecline': 'キャンセル',
  'cloud.replaceTitle': 'クラウドの分を使う',
  'cloud.replaceConfirm':
    '「{nickname}」のクラウドバックアップが、この端末のカードと進捗をまるごと置き換えます。元には戻せません。' +
    'この端末の分を残したい場合は、いったんキャンセルして、「データ」画面からバックアップファイルを書き出してください。続けますか？',
  'cloud.replaceAccept': '続ける',
  'cloud.firstBackupTitle': '「{nickname}」のクラウドバックアップはまだありません',
  'cloud.firstBackupBody':
    'この端末のカードと進捗でバックアップを作りますか。それともこの端末を空にして、最初から始めますか。空にすると元には戻せません。',
  'cloud.firstBackupUseLocal': 'この端末の分を使う',
  'cloud.firstBackupBlank': '空にして最初から',
  'cloud.cancel': 'キャンセル',
  'cloud.wrongPassword': 'ニックネームまたはパスワードが違います',
  'cloud.tooLarge':
    'カードの枚数がクラウドバックアップの上限を超えたため、今回はアップロードしていません。「データ」の手動バックアップからファイルに書き出して保存してください。この端末のカードと進捗にはまったく影響ありません。',
  'cloud.offlineNote': '進捗はまだアップロードされていません。接続が戻れば自動で送られます',
  'cloud.readFailed': 'クラウドの読み取りに失敗しました（{status}）',
  'cloud.writeFailed': 'クラウドへの書き込みに失敗しました（{status}）',
  'cloud.noTimestamp': 'クラウドがタイムスタンプを返しませんでした',
  'accessCode.rejected': 'アクセスコードがクラウドに拒否され、アップロードされませんでした',
  'cloud.credentialsRequired': 'ニックネームとパスワードの両方を入力してください。',
  'cloud.newPasswordRequired': '新しいパスワードを入力してください。',
  'cloud.notSignedIn': 'ログインしていないため、パスワードを変更できません。',
  'storage.invalidJson': '有効な JSON ファイルではありません：{reason}',
  'storage.corrupted': 'この端末に保存されたデータが壊れていて読み取れません：{reason}',
  'storage.notObject': '中身がオブジェクトではありません',
  'storage.noCards': 'カードの一覧が見つかりません',
  'storage.bookNotObject': '{index}冊目の単語帳がオブジェクトではありません',
  'storage.bookMissingField': '{index}冊目の単語帳に{field}フィールドがありません',
  'storage.cardNotObject': '{index}枚目のカードがオブジェクトではありません',
  'storage.cardMissingField': '{index}枚目のカードに{field}フィールドがありません',
  'reading.cellsRequired': '{kanji}の読みセルはすべて入力してください',
  'reading.kanaRequired': '{kanji}の読みは仮名で入力してください',
  'reading.prefillMismatch': 'AI が返した読みがこの見出し語と一致しません',
  'reading.unknownReason': '原因不明',
  'gemini.timeout': '{seconds}秒待っても応答がありません',
  'gemini.offline': 'Gemini に接続できません',
  'gemini.quotaExhausted': '現在利用できません。しばらくしてからお試しください',
  'gemini.httpError': 'Gemini が{status}を返しました：{reason}',
  'gemini.httpErrorNoReason': 'Gemini が{status}を返しました：理由の記載はありません',
  'gemini.unreadable': 'Gemini の応答を解釈できません',
  'gemini.emptyReply': 'Gemini の応答に内容がありません',
  'gemini.notJson': 'Gemini の応答が JSON ではありません',
  'spelling.roundOver': 'このラウンドは終了しています。集計する問題がありません',
  'spelling.settledCorrect': '正解・{points}ポイント',
  'spelling.settledWrong': '不正解・{points}ポイント',
  'spelling.settledTimeout': '時間切れ・{points}ポイント',
  'spelling.noCards':
    '選んだ単語帳では問題をつくれません。カードが1枚もないか、どのカードも漢字に読みがついていません。別の単語帳を選んでから始めてください。',
  'spelling.noBooksTitle': '単語帳がまだありません',
  'spelling.noBooksNote': '1冊つくってカードを何枚か追加すれば、スペルを始められます。',
  'spelling.quit': '終了',
  'spelling.correctRatio': '{correct} / {total}',
  // 頂上那一格是「正解数」，逐格對照那一行是「正解」。同一個畫面上兩個都在，刻意分成兩個詞。
  'spelling.correctLabel': '正解数',
  'spelling.pointsLabel': '合計',
  'spelling.averageLabel': '平均',
  'spelling.yourTry': '入力',
  'spelling.answer': '正解',
  'spelling.noMistakes': 'このラウンドは全問正解です。見くらべるものはありません。',
  'spelling.nothingAnswered': 'このラウンドはまだ1問も解いていません。',
  'spelling.again': 'もう1ラウンド',
  'spelling.switchBooksConfirm':
    '単語帳を変えると、選んだ単語帳で新しいラウンドを始めます。このラウンドの成績は残りません。変えますか？',
  'quiz.roundOver': 'このラウンドは終了しています。集計する問題がありません',
  'quiz.noBooksTitle': '単語帳がまだありません',
  'quiz.noBooksNote': '1冊つくってカードを何枚か追加すれば、クイズを始められます。',
  'quiz.noCardsNote':
    '選んだ単語帳では問題をつくれません。意味が書かれたカードが1枚もありません。別の単語帳を選ぶか、カードを何枚か追加してから始めてください。',
  'quiz.noKeyNote':
    'すべてのカードを合わせても違う意味が4つそろいません。カードを何枚か追加するか、「データ」で Gemini API キーを設定すると、Gemini が間違いの選択肢をつくって補います。',
  'quiz.fakesFailedNote':
    'すべてのカードを合わせても違う意味が4つそろわず、今回は Gemini による選択肢の補充もうまくいきませんでした。しばらくしてからもう一度試すか、カードを何枚か追加してください。',
  'quiz.preparing': 'Gemini に選択肢を頼んでいます…',
  'quiz.quit': '終了',
  // 與 `spelling.settled*` 同字同形。
  'quiz.settledCorrect': '正解・{points}ポイント',
  'quiz.settledWrong': '不正解・{points}ポイント',
  'quiz.settledTimeout': '時間切れ・{points}ポイント',
  'quiz.correctRatio': '{correct} / {total}',
  'quiz.correctLabel': '正解数',
  'quiz.pointsLabel': '合計',
  'quiz.averageLabel': '平均',
  // 與拼字答題頁那句逾時同字。
  'quiz.timedOut': '時間切れ',
  'quiz.noMistakes': 'このラウンドは全問正解です。覚え直すものはありません。',
  'quiz.nothingAnswered': 'このラウンドはまだ1問も答えていません。',
  'quiz.again': 'もう1ラウンド',
  'quiz.switchBooksConfirm':
    '単語帳を変えると、選んだ単語帳で新しいラウンドを始めます。このラウンドの成績は残りません。変えますか？',
  'reminder.title': '復習の時間です',
  'reminder.body': '今日は{count}枚が期日です',
  'toast.close': '閉じる',
};

export default ja;
