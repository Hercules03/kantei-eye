import type { AmbitionLevel, StatKey } from '../data/types';

export type Locale = 'zh' | 'ja';

export const LOCALE_STORAGE_KEY = 'kantei-eye-locale';

export function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh';
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ja' || saved === 'zh') return saved;
  } catch {
    // Ignore storage access errors in private iframes.
  }
  return 'zh';
}

export interface UiStrings {
  htmlLang: string;
  docTitle: string;
  brandTitle: string;
  brandSub: string;
  toggleLabel: string;
  toggleAria: string;
  statusLoading: string;
  statusError: string;
  statusLive: string;
  mirrorTitle: string;
  flipTitle: string;
  sfxOnTitle: string;
  sfxOffTitle: string;
  demoBtn: string;
  openCameraBtn: string;
  entryTitle: string;
  entryDesc: string;
  entryStartBtn: string;
  entryDemoBtn: string;
  entryPhotoBtn: string;
  entryNote: string;
  sharedToast: string;
  savedToast: string;
  photoLabel: string;
  photoPickBtn: string;
  photoNoFaces: string;
  photoHint: string;
  photoLoading: string;
  photoExitBtn: string;
  exprBtnOff: string;
  exprBtnLoading: string;
  exprBtnError: string;
  qrScanBtn: string;
  qrScanActive: string;
  qrBadgeLoaded: string;
  pdfUploadBtn: string;
  pdfReading: string;
  pdfErr: string;
  actionPlanTitle: string;
  rosterTabScorecard: string;
  csvImportBtn: string;
  csvErrorFormat: string;
  csvImportedToast: (count: number) => string;
  scorecardRoleLabel: string;
  scorecardNotesLabel: string;
  scorecardNotesPlaceholder: string;
  scorecardSaveBtn: string;
  scorecardCopyMdBtn: string;
  scorecardCopiedBtn: string;
  importTabAi: string;
  aiProviderLabel: string;
  aiKeyLabel: string;
  aiKeyPlaceholder: string;
  aiModelLabel: string;
  aiClearKeyBtn: string;
  aiHint: string;
  aiBtn: string;
  aiLoading: string;
  aiMissingKey: string;
  aiRequestErr: string;
  aiParseErr: string;
  qrModeCard: string;
  qrModeVcard: string;
  vcardDownloadBtn: string;
  vcardOrgLabel: string;
  vcardTitleLabel: string;
  vcardEmailLabel: string;
  vcardUrlLabel: string;
  vcardGithubLabel: string;
  errNoGetUserMedia: string;
  errPermissionDenied: string;
  errNoCamera: string;
  searchingFace: string;
  demoTargetLabel: string;
  tapTargetHint: string;
  dockReroll: string;
  dockPresets: string;
  dockQuiz: string;
  dockImport: string;
  dockCapture: string;
  rosterTabPresets: string;
  rosterTabSaved: string;
  rosterTabDuo: string;
  rosterEmpty: string;
  rosterSaveBtn: string;
  rosterSavedBtn: string;
  rosterDeleteAria: string;
  rosterTeamAvgAmb: string;
  duoPickA: string;
  duoPickB: string;
  duoSynergy: string;
  duoAmbDelta: string;
  duoNeedTwo: string;
  importTabJd: string;
  importTabPhoto: string;
  jdLabel: string;
  jdPlaceholder: string;
  jdCvLabel: string;
  jdBtn: string;
  jdTooShort: string;
  captureTabPng: string;
  captureTabQr: string;
  captureTabBio: string;
  qrHint: string;
  qrCopyLink: string;
  qrCopied: string;
  bioGithubTitle: string;
  bioLinkedInTitle: string;
  bioCopyBtn: string;
  bioCopiedBtn: string;
  hudAriaPrefix: string;
  hudExpand: string;
  hudCollapse: string;
  overallLabel: string;
  overallTitle: string;
  legendCurrent: string;
  legendPotential: string;
  ambitionLabel: string;
  aptitudeAria: string;
  statLabels: Record<StatKey, { main: string; en: string }>;
  aptitudeLabels: Record<string, { main: string; en: string }>;
  sourceLabels: {
    preset: string;
    random: string;
    quiz: string;
    json: string;
    text: string;
    github: string;
    jd: string;
    csv: string;
    scorecard: string;
    ai: string;
  };
  ambitionBadges: Record<AmbitionLevel, { main: string; en: string }>;
  closeAria: string;
  presetEyebrow: string;
  presetTitle: string;
  presetAmbPrefix: string;
  quizEyebrow: string;
  quizNameHeading: string;
  quizStepHeading: (step: number, total: number) => string;
  quizNameLabel: string;
  quizNamePlaceholder: string;
  quizNameHint: string;
  quizStartBtn: string;
  quizRestartBtn: string;
  quizPrevBtn: string;
  quizDefaultName: string;
  importEyebrow: string;
  importTitle: string;
  importTabText: string;
  importTabGithub: string;
  importTabJson: string;
  importTextNameLabel: string;
  importTextNamePlaceholder: string;
  importTextPlaceholder: string;
  importTextHint: string;
  importTextBtn: string;
  importTextTooShort: string;
  githubLabel: string;
  githubPlaceholder: string;
  githubHint: string;
  githubBtn: string;
  githubLoading: string;
  githubInvalidUser: string;
  githubNotFound: string;
  githubRateLimit: string;
  githubNetworkErr: string;
  importHint: string;
  importCopyBtn: string;
  importCopiedBtn: string;
  importApplyBtn: string;
  importClipboardErr: string;
  importInvalidFallback: string;
  importJsonErrors: {
    syntax: string;
    root: string;
    name: string;
    stats: string;
  };
  jsonFallbackTitle: string;
  jsonFallbackTrait: string;
  jsonFallbackTraitDesc: string;
  jsonFallbackApt: string;
  captureEyebrow: string;
  captureTitle: string;
  captureLoading: string;
  captureError: string;
  captureShareBtn: string;
  captureDownloadBtn: string;
  captureRetakeBtn: string;
  captureHint: string;
  exportFooterNote: string;
}

export const UI_TEXT: Record<Locale, UiStrings> = {
  zh: {
    htmlLang: 'zh-Hant',
    docTitle: '鑑定眼 Appraisal Eye',
    brandTitle: '鑑定眼',
    brandSub: 'Appraisal Eye',
    toggleLabel: '日本語',
    toggleAria: '切換至日文模式',
    statusLoading: '載入模型',
    statusError: '模型離線',
    statusLive: 'LIVE',
    mirrorTitle: 'Mirror / 鏡像',
    flipTitle: 'Switch camera / 切換鏡頭',
    sfxOnTitle: 'SFX 開（點擊靜音）',
    sfxOffTitle: 'SFX 靜音（點擊開啟）',
    demoBtn: 'Demo',
    openCameraBtn: '開鏡頭',
    entryTitle: '鑑定眼 Appraisal Eye',
    entryDesc:
      '跟住人面飄浮嘅深藍全息鑑定面板 — 今日係娛樂 prototype，未來可直接駁入 CV、GitHub 或團隊 skill matrix。',
    entryStartBtn: '開啟鑑定鏡頭',
    entryDemoBtn: '先玩演示 Demo',
    entryPhotoBtn: '上傳相片鑑定',
    entryNote: '純本地人面定位 · 唔會儲存或上傳相片 · 亦唔會靠樣貌推斷真實性格',
    sharedToast: '已開啟分享鑑定卡（可撳右上開鏡頭或直接儲存）',
    savedToast: '已收編入家臣名冊',
    photoLabel: '選擇單人或團體相片',
    photoPickBtn: '選擇相片（Photo）',
    photoNoFaces: '相片入面暫時搵唔到清晰人面，仍可直接使用鑑定卡同影相匯出。',
    photoHint: '完全本地辨識相片中所有人面，點擊任何目標即可切換鑑定卡並匯出 PNG。',
    photoLoading: '辨識相片人面中…',
    photoExitBtn: '換相',
    exprBtnOff: '表情 Buff',
    exprBtnLoading: '載入表情模型…',
    exprBtnError: '表情模型失敗',
    qrScanBtn: '掃 QR 證',
    qrScanActive: '對準 QR 證…',
    qrBadgeLoaded: '已載入 QR 授權 Profile',
    pdfUploadBtn: '上傳 PDF CV',
    pdfReading: '解析 PDF 中…',
    pdfErr: '未能讀取 PDF 文字（掃描圖片 PDF 暫不支援）。',
    actionPlanTitle: '升級行動 / 面試建議',
    rosterTabScorecard: '評分表',
    csvImportBtn: '匯入 CSV 團隊',
    csvErrorFormat: 'CSV 格式錯誤：需要表頭（至少要有 name / 姓名）及至少一行成員資料。',
    csvImportedToast: (count) => `已批次匯入 ${count} 位團隊成員`,
    scorecardRoleLabel: '職位 / Role',
    scorecardNotesLabel: '風險與亮點備註',
    scorecardNotesPlaceholder: '記錄面試觀察、強弱項或 follow-up 問題…',
    scorecardSaveBtn: '生成卡並收編',
    scorecardCopyMdBtn: '複製 Markdown',
    scorecardCopiedBtn: '已複製',
    importTabAi: 'AI (BYOK)',
    aiProviderLabel: 'AI Provider',
    aiKeyLabel: 'API Key（僅儲於你嘅瀏覽器）',
    aiKeyPlaceholder: '貼上 Gemini 或 OpenAI API Key',
    aiModelLabel: 'Model',
    aiClearKeyBtn: '清除 Key',
    aiHint: '完全直接由你部機呼叫 API，唔經過任何後端；Key 可隨時清除。會一併產生 3 條面試追問。',
    aiBtn: 'AI 深度解析',
    aiLoading: 'AI 解析中…',
    aiMissingKey: '請先輸入 API Key。',
    aiRequestErr: 'AI API 呼叫失敗，請檢查 Key、CORS 或額度。',
    aiParseErr: 'AI 回傳格式未能解析為 JSON。',
    qrModeCard: '鑑定卡 QR',
    qrModeVcard: 'vCard 名片',
    vcardDownloadBtn: '下載 .vcf',
    vcardOrgLabel: '公司 / 組織',
    vcardTitleLabel: '職稱',
    vcardEmailLabel: 'Email',
    vcardUrlLabel: 'LinkedIn / 網站',
    vcardGithubLabel: 'GitHub',
    errNoGetUserMedia:
      '瀏覽器未能開啟鏡頭。手機測試請用 HTTPS（npm run dev:mobile）並喺 Safari/Chrome 授權鏡頭。',
    errPermissionDenied: '鏡頭權限被拒絕。請喺瀏覽器設定允許鏡頭，或者先玩「演示模式 Demo」。',
    errNoCamera: '暫時搵唔到可用鏡頭，你可以直接玩「演示模式 Demo」。',
    searchingFace: '搵緊目標人面... Point at a face',
    demoTargetLabel: 'DEMO TARGET LOCKED',
    tapTargetHint: '點擊切換',
    dockReroll: '再鑑定',
    dockPresets: '名冊',
    dockQuiz: '測驗',
    dockImport: '匯入',
    dockCapture: '影相',
    rosterTabPresets: '預設角色',
    rosterTabSaved: '家臣名冊',
    rosterTabDuo: '雙人相性',
    rosterEmpty: '未有收編家臣。喺鑑定卡按「+ 收編」或匯入 CV / GitHub 後儲存！',
    rosterSaveBtn: '+ 收編',
    rosterSavedBtn: '已收編',
    rosterDeleteAria: '移除家臣',
    rosterTeamAvgAmb: '平均野心',
    duoPickA: '人物 A',
    duoPickB: '人物 B',
    duoSynergy: '互補相性',
    duoAmbDelta: '野心差值',
    duoNeedTwo: '至少要有 2 張角色卡（名冊 + 預設會自動補位）',
    importTabJd: 'JD×CV',
    importTabPhoto: '相片',
    jdLabel: '貼上 Job Description (JD)',
    jdPlaceholder: '貼上職位要求（職責、必備技能、年資等）…',
    jdCvLabel: '貼上 CV / 履歷摘要',
    jdBtn: '計算 JD×CV 適性',
    jdTooShort: 'JD 同 CV 都要貼至少 16 個字先計得準。',
    captureTabPng: 'PNG 卡片',
    captureTabQr: 'QR 連結',
    captureTabBio: 'Bio 文字',
    qrHint: '零 backend！資料壓縮喺網址 #card=... 入面，對方掃 QR 或開 link 即睇全息卡。',
    qrCopyLink: '複製分享連結',
    qrCopied: '已複製連結',
    bioGithubTitle: 'GitHub README Markdown',
    bioLinkedInTitle: 'LinkedIn / 自我介紹短文',
    bioCopyBtn: '複製',
    bioCopiedBtn: '已複製',
    hudAriaPrefix: '鑑定結果',
    hudExpand: '詳情',
    hudCollapse: '收合',
    overallLabel: '潛力',
    overallTitle: '綜合上限潛力',
    legendCurrent: '現時 Current',
    legendPotential: '上限潛力 Max Potential',
    ambitionLabel: '野心 Ambition',
    aptitudeAria: '兵種適性',
    statLabels: {
      leadership: { main: '統率', en: 'Leadership' },
      valor: { main: '武勇', en: 'Valor' },
      intellect: { main: '知略', en: 'Intellect' },
      politics: { main: '政治', en: 'Politics' },
    },
    aptitudeLabels: {
      infantry: { main: '步兵', en: 'INF' },
      cavalry: { main: '騎兵', en: 'CAV' },
      archer: { main: '弓兵', en: 'ARC' },
      magic: { main: '魔法', en: 'MAG' },
    },
    sourceLabels: {
      preset: 'Preset · 預設',
      random: 'Reroll · 娛樂隨機',
      quiz: 'Quiz · 4題速測',
      json: 'JSON · 外部資料',
      text: 'CV / Bio · 關鍵字估算',
      github: 'GitHub · 公開數據',
      jd: 'JD × CV · 崗位適性',
      csv: 'CSV · 團隊批次',
      scorecard: 'Scorecard · 面試評分',
      ai: 'AI (BYOK) · 深度解析',
    },
    ambitionBadges: {
      critical: { main: '極危 · 隨時自立', en: 'CRITICAL' },
      high: { main: '高危 · 準備跳槽', en: 'HIGH RISK' },
      mid: { main: '觀望 · 可被加薪收買', en: 'WATCH' },
      low: { main: '安心 · 忠誠打工仔', en: 'LOYAL' },
    },
    closeAria: '關閉',
    presetEyebrow: 'Presets · 預設角色',
    presetTitle: '揀一個鑑定範本',
    presetAmbPrefix: '野心',
    quizEyebrow: 'Quiz · 4題速測',
    quizNameHeading: '受鑑定者稱號',
    quizStepHeading: (step, total) => `第 ${step} / ${total} 題`,
    quizNameLabel: '輸入你或朋友個名 / 花名（可留空）',
    quizNamePlaceholder: '例如：阿強 / Alex',
    quizNameHint: '純娛樂速測；答完即時生成「現時 vs 上限潛力」同「野心」鑑定面板。',
    quizStartBtn: '開始鑑定',
    quizRestartBtn: '重來',
    quizPrevBtn: '上一題',
    quizDefaultName: '受鑑定者',
    importEyebrow: 'Data Boundary · 資料匯入',
    importTitle: '貼文字 / GitHub / JSON 轉鑑定卡',
    importTabText: 'CV / LinkedIn',
    importTabGithub: 'GitHub',
    importTabJson: 'JSON',
    importTextNameLabel: '受鑑定者名稱（可留空自動抓第一行）',
    importTextNamePlaceholder: '例如：Alex / 阿強',
    importTextPlaceholder:
      '貼上 LinkedIn About、CV 摘要或自我介紹（中/英/日文皆可）…\n例如：5+ years building TypeScript & AI agents, led team of 6 engineers, launched B2B SaaS platform, side project builder.',
    importTextHint:
      '100% 本地關鍵字 rubric 估算，資料唔會離開你部機；唔係 AI 讀心，純粹將文字經歷變成 RPG 能力卡。',
    importTextBtn: '解析並套用到 HUD',
    importTextTooShort: '文字太短啦，請貼至少 16 個字嘅經歷或簡介。',
    githubLabel: 'GitHub Username 或 Profile URL',
    githubPlaceholder: '例如：Hercules03 或 https://github.com/Hercules03',
    githubHint:
      '直接讀取 GitHub 公開 API（repos / stars / followers / languages），無需登入或 token。',
    githubBtn: '讀取 GitHub 並鑑定',
    githubLoading: '讀取緊公開數據…',
    githubInvalidUser: '無效 GitHub username。請輸入英數或連字號帳號名。',
    githubNotFound: '搵唔到呢個 GitHub 帳號，請檢查拼法。',
    githubRateLimit: 'GitHub 公開 API 暫時超過次數上限，請遲啲再試或用 CV 貼文模式。',
    githubNetworkErr: '未能連線到 GitHub API，請檢查網絡後再試。',
    importHint:
      '未來將 CV、GitHub、Team Skill Matrix 轉成同一個 JSON schema，HUD 唔洗改任何 code 就可以即插即用。',
    importCopyBtn: '複製 JSON',
    importCopiedBtn: '已複製',
    importApplyBtn: '套用到 HUD',
    importClipboardErr: '未能自動複製，請手動全選複製。Clipboard permission denied.',
    importInvalidFallback: '無效資料',
    importJsonErrors: {
      syntax: 'JSON 格式錯誤（請檢查括號或逗號）。Invalid JSON syntax.',
      root: 'JSON 必須係一個 object。Root must be a JSON object.',
      name: '缺少必填欄位 "name"。Missing required string field: name.',
      stats: 'stats 必須包含 leadership、valor、intellect、politics，每個都有 { current, max } 數字。',
    },
    jsonFallbackTitle: '自訂檔案',
    jsonFallbackTrait: '潛力未覺醒',
    jsonFallbackTraitDesc: '由外部 JSON / Team Profile 匯入嘅數值。',
    jsonFallbackApt: '適性',
    captureEyebrow: 'Synth Hologram Card · PNG Export',
    captureTitle: '全息鑑定卡已合成',
    captureLoading: '合成緊 1080×1350 高清 PNG…',
    captureError: '生成 PNG 失敗，請再試一次。',
    captureShareBtn: '直接分享',
    captureDownloadBtn: '下載 PNG',
    captureRetakeBtn: '再影一張',
    captureHint: '手機可按「直接分享」send 畀 friend 或長按圖片儲存相簿。',
    exportFooterNote: '娛樂原型 · 非人面分析',
  },
  ja: {
    htmlLang: 'ja',
    docTitle: '鑑定スキル Kantei Eye',
    brandTitle: '鑑定スキル',
    brandSub: 'Kantei Eye',
    toggleLabel: '繁中',
    toggleAria: '繁體中文・英語モードに切替',
    statusLoading: '読込中',
    statusError: 'オフライン',
    statusLive: 'LIVE',
    mirrorTitle: 'ミラー反転',
    flipTitle: 'カメラ切替',
    sfxOnTitle: '効果音 ON（クリックで消音）',
    sfxOffTitle: '効果音 OFF（クリックで有効）',
    demoBtn: 'デモ',
    openCameraBtn: 'カメラ起動',
    entryTitle: '鑑定スキル Kantei Eye',
    entryDesc:
      '顔に追従する濃青ホログラム鑑定パネル — 今はエンタメ試作版、将来は職務経歴書・GitHub・チームスキル表をそのまま接続可能。',
    entryStartBtn: '鑑定カメラを起動',
    entryDemoBtn: 'デモを試す',
    entryPhotoBtn: '写真をアップロード',
    entryNote: '端末内での顔位置検出のみ · 画像は保存・送信されず、顔から能力や性格は推定しません',
    sharedToast: '共有された鑑定カードを表示中',
    savedToast: '家臣名簿に登録しました',
    photoLabel: '個人または集合写真を選択',
    photoPickBtn: '写真を選ぶ',
    photoNoFaces: '明確な顔を検出できませんでしたが、カード表示と PNG 出力は利用できます。',
    photoHint: '端末内で写真内の顔を全員検出し、タップで対象を切り替えて PNG 保存できます。',
    photoLoading: '写真内の顔を検出中…',
    photoExitBtn: '写真変更',
    exprBtnOff: '表情バフ',
    exprBtnLoading: 'モデル読込中…',
    exprBtnError: '読込失敗',
    qrScanBtn: 'QR証スキャン',
    qrScanActive: 'QR証をかざす…',
    qrBadgeLoaded: 'QR 公開プロフィール読込完了',
    pdfUploadBtn: 'PDF 履歴書読込',
    pdfReading: 'PDF 解析中…',
    pdfErr: 'PDF からテキストを抽出できませんでした（スキャン画像 PDF は非対応）。',
    actionPlanTitle: '強化プラン / 面接質問',
    rosterTabScorecard: '評価表',
    csvImportBtn: 'CSV チーム取込',
    csvErrorFormat: 'CSV 形式エラー：ヘッダー（name / 名前 必須）と1行以上のデータが必要です。',
    csvImportedToast: (count) => `${count} 名のチームデータを一括取込しました`,
    scorecardRoleLabel: '職種 / Role',
    scorecardNotesLabel: '所見・リスクメモ',
    scorecardNotesPlaceholder: '面接での強み・懸念点・次回確認事項…',
    scorecardSaveBtn: '生成して名簿登録',
    scorecardCopyMdBtn: 'Markdownコピー',
    scorecardCopiedBtn: 'コピー済',
    importTabAi: 'AI (BYOK)',
    aiProviderLabel: 'AI Provider',
    aiKeyLabel: 'API Key（端末内のみ保存）',
    aiKeyPlaceholder: 'Gemini / OpenAI の API Key を入力',
    aiModelLabel: 'モデル',
    aiClearKeyBtn: 'Key削除',
    aiHint: 'バックエンド不要でブラウザから直接 API を呼び出します。面接質問3件も同時生成。',
    aiBtn: 'AI 詳細解析',
    aiLoading: 'AI 解析中…',
    aiMissingKey: 'API Key を入力してください。',
    aiRequestErr: 'AI API 呼び出しに失敗しました。Key・CORS・上限を確認してください。',
    aiParseErr: 'AI の応答を JSON として解析できませんでした。',
    qrModeCard: '鑑定カード QR',
    qrModeVcard: 'vCard 名刺',
    vcardDownloadBtn: '.vcf 保存',
    vcardOrgLabel: '会社 / 組織',
    vcardTitleLabel: '役職',
    vcardEmailLabel: 'Email',
    vcardUrlLabel: 'LinkedIn / Web',
    vcardGithubLabel: 'GitHub',
    errNoGetUserMedia:
      'カメラを起動できませんでした。スマホ確認は HTTPS（npm run dev:mobile）でアクセスして権限を許可してください。',
    errPermissionDenied: 'カメラ権限が拒否されました。ブラウザ設定で許可するか、デモをお試しください。',
    errNoCamera: '利用可能なカメラが見つかりません。デモモードをご利用いただけます。',
    searchingFace: '対象を探索中… カメラに顔を映してください',
    demoTargetLabel: 'DEMO 対象ロック完了',
    tapTargetHint: 'タップ切替',
    dockReroll: '再鑑定',
    dockPresets: '名簿',
    dockQuiz: '診断',
    dockImport: '取込',
    dockCapture: '撮影',
    rosterTabPresets: '既定キャラ',
    rosterTabSaved: '家臣名簿',
    rosterTabDuo: '二人相性',
    rosterEmpty: '登録された家臣はまだいません。「+ 登用」で保存できます！',
    rosterSaveBtn: '+ 登用',
    rosterSavedBtn: '登用済',
    rosterDeleteAria: '削除',
    rosterTeamAvgAmb: '平均野心',
    duoPickA: '対象 A',
    duoPickB: '対象 B',
    duoSynergy: '補完相性',
    duoAmbDelta: '野心差',
    duoNeedTwo: '比較には 2 名以上のカードが必要です',
    importTabJd: 'JD×CV',
    importTabPhoto: '写真',
    jdLabel: '求人票（JD）を貼り付け',
    jdPlaceholder: '求めるスキル・業務内容・必須要件を貼り付け…',
    jdCvLabel: '職務経歴書（CV）を貼り付け',
    jdBtn: 'JD×CV 適合度を診断',
    jdTooShort: 'JD と CV はそれぞれ16文字以上入力してください。',
    captureTabPng: 'PNG保存',
    captureTabQr: 'QR共有',
    captureTabBio: 'Bio文章',
    qrHint: 'サーバー不要！データは URL #card=... に格納され、QR やリンクから即表示できます。',
    qrCopyLink: '共有リンクをコピー',
    qrCopied: 'コピー済',
    bioGithubTitle: 'GitHub README Markdown',
    bioLinkedInTitle: 'LinkedIn / SNS 紹介文',
    bioCopyBtn: 'コピー',
    bioCopiedBtn: 'コピー済',
    hudAriaPrefix: '鑑定結果',
    hudExpand: '詳細',
    hudCollapse: '閉じる',
    overallLabel: '潜在',
    overallTitle: '総合潜在能力',
    legendCurrent: '現在能力 Current',
    legendPotential: '潜在能力 Max',
    ambitionLabel: '野心 Ambition',
    aptitudeAria: '兵科適性',
    statLabels: {
      leadership: { main: '統率', en: 'Leadership' },
      valor: { main: '武勇', en: 'Valor' },
      intellect: { main: '知略', en: 'Intellect' },
      politics: { main: '政治', en: 'Politics' },
    },
    aptitudeLabels: {
      infantry: { main: '歩兵', en: 'INF' },
      cavalry: { main: '騎兵', en: 'CAV' },
      archer: { main: '弓兵', en: 'ARC' },
      magic: { main: '魔法兵', en: 'MAG' },
    },
    sourceLabels: {
      preset: 'Preset · 既定キャラ',
      random: 'Reroll · ランダム鑑定',
      quiz: 'Quiz · 4問スピード診断',
      json: 'JSON · 外部データ',
      text: 'CV / Bio · テキスト推定',
      github: 'GitHub · 公開データ',
      jd: 'JD × CV · 職務適合度',
      csv: 'CSV · チーム一括',
      scorecard: 'Scorecard · 面接評価',
      ai: 'AI (BYOK) · 詳細解析',
    },
    ambitionBadges: {
      critical: { main: '危険 · 独立秒読み', en: 'CRITICAL' },
      high: { main: '高リスク · 転職予備軍', en: 'HIGH RISK' },
      mid: { main: '注意 · 昇給で懐柔可', en: 'WATCH' },
      low: { main: '安心 · 忠誠社員', en: 'LOYAL' },
    },
    closeAria: '閉じる',
    presetEyebrow: 'Presets · 既定キャラ',
    presetTitle: '鑑定サンプルを選択',
    presetAmbPrefix: '野心',
    quizEyebrow: 'Quiz · 4問スピード診断',
    quizNameHeading: '被鑑定者の名前',
    quizStepHeading: (step, total) => `第 ${step} / ${total} 問`,
    quizNameLabel: 'あなたや友人の名前・あだ名（空欄OK）',
    quizNamePlaceholder: '例：タロウ / Alex',
    quizNameHint: 'エンタメ診断です。回答すると「現在 vs 潜在能力」と「野心」パネルを即時生成します。',
    quizStartBtn: '鑑定スタート',
    quizRestartBtn: 'やり直す',
    quizPrevBtn: '前の質問',
    quizDefaultName: '被鑑定者',
    importEyebrow: 'Data Boundary · データ取込',
    importTitle: 'テキスト / GitHub / JSON から鑑定',
    importTabText: 'CV / LinkedIn',
    importTabGithub: 'GitHub',
    importTabJson: 'JSON',
    importTextNameLabel: '被鑑定者の名前（空欄なら先頭行から自動抽出）',
    importTextNamePlaceholder: '例：タロウ / Alex',
    importTextPlaceholder:
      'LinkedIn の自己紹介や職務経歴書を貼り付け（日・英・中OK）…\n例：5年以上の TypeScript / AI 開発経験、6名チームのリーダー、B2B SaaS 立ち上げ、個人開発あり。',
    importTextHint:
      '100% 端末内のキーワード基準で算出するため、入力文は外部送信されません。',
    importTextBtn: '解析して HUD に反映',
    importTextTooShort: 'テキストが短すぎます。16文字以上の経歴や紹介文を貼り付けてください。',
    githubLabel: 'GitHub ユーザー名 または URL',
    githubPlaceholder: '例：Hercules03 または https://github.com/Hercules03',
    githubHint:
      'GitHub 公開 API（repos / stars / followers / languages）から直接取得します。ログイン不要。',
    githubBtn: 'GitHub を読み込んで鑑定',
    githubLoading: '公開データを取得中…',
    githubInvalidUser: '無効な GitHub ユーザー名です。英数字・ハイフンで入力してください。',
    githubNotFound: '該当する GitHub アカウントが見つかりませんでした。',
    githubRateLimit: 'GitHub 公開 API の上限に達しました。時間を置くかテキスト貼付をご利用ください。',
    githubNetworkErr: 'GitHub API へ接続できませんでした。通信環境をご確認ください。',
    importHint:
      '将来は履歴書・GitHub・スキル表を同じ JSON スキーマへ変換するだけで、HUD 無改修のまま接続できます。',
    importCopyBtn: 'JSONをコピー',
    importCopiedBtn: 'コピー済み',
    importApplyBtn: 'HUDに適用',
    importClipboardErr: '自動コピーに失敗しました。手動で選択してコピーしてください。',
    importInvalidFallback: '無効なデータ',
    importJsonErrors: {
      syntax: 'JSON 構文エラーです（括弧・カンマを確認してください）。',
      root: 'JSON のルートは object である必要があります。',
      name: '必須フィールド "name"（文字列）がありません。',
      stats: 'stats には leadership・valor・intellect・politics（各 { current, max } 数値）が必要です。',
    },
    jsonFallbackTitle: 'カスタムプロファイル',
    jsonFallbackTrait: '潜在能力・未覚醒',
    jsonFallbackTraitDesc: '外部 JSON / チームプロフィールから取り込まれた数値です。',
    jsonFallbackApt: '適性',
    captureEyebrow: 'Synth Hologram Card · PNG出力',
    captureTitle: 'ホログラム鑑定カード生成完了',
    captureLoading: '1080×1350 高画質 PNG を合成中…',
    captureError: 'PNG の生成に失敗しました。もう一度お試しください。',
    captureShareBtn: 'そのまま共有',
    captureDownloadBtn: 'PNGを保存',
    captureRetakeBtn: '撮り直す',
    captureHint: 'スマホでは「そのまま共有」または画像を長押しして写真アプリへ保存できます。',
    exportFooterNote: 'エンタメ試作 · 顔診断なし',
  },
};
