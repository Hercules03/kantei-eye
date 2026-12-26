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
  meshBtn: string;
  meshLoading: string;
  voiceBtn: string;
  voiceListening: string;
  voiceUnsupported: string;
  handBtn: string;
  handLoading: string;
  handHoldLabel: string;
  bootStages: [string, string, string];
  qrScanBtn: string;
  qrScanActive: string;
  qrBadgeLoaded: string;
  mirrorShort: string;
  pillShort: {
    mesh: string;
    expr: string;
    voice: string;
    hand: string;
    qr: string;
    mirror: string;
  };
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
  dockOptics: string;
  dockProfile: string;
  dockPresets: string;
  dockQuiz: string;
  dockImport: string;
  dockCapture: string;
  trajectoryTitle: string;
  opticsChip: string;
  opticsTitle: string;
  opticsSub: string;
  opticsNotice: string;
  opticsWaiting: string;
  opticsBindBtn: string;
  opticsDemoTag: string;
  opticsLabels: {
    gaze: string;
    stability: string;
    lighting: string;
    expression: string;
  };
  opticsExprStates: {
    neutral: string;
    smile: string;
    focused: string;
    speaking: string;
    animated: string;
  };
  opticsFraming: {
    centered: string;
    'shift-left': string;
    'shift-right': string;
    'too-close': string;
    'too-far': string;
    'low-light': string;
  };
  coachTitle: string;
  coachStart: string;
  coachStop: string;
  coachUnsupported: string;
  coachPaceLabels: {
    idle: string;
    slow: string;
    optimal: string;
    fast: string;
  };
  historyTitle: string;
  historyDays: (n: number) => string;
  ghDeepLinkLoading: (u: string) => string;
  ghDeepLinkLoaded: (u: string) => string;
  quickLookupLabel: string;
  quickLookupHint: string;
  glassModeTitle: string;
  nfcTitle: string;
  nfcDesc: string;
  nfcCopyBtn: string;
  nfcCopiedBtn: string;
  proximityTitle: string;
  nfcReadBtn: string;
  nfcReading: string;
  bleScanBtn: string;
  bleHint: string;
  proximityIosNote: string;
  proximityEmpty: string;
  menuBtn: string;
  menuTitle: string;
  menuSensors: string;
  menuTools: string;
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
    docTitle: 'KANTEI // EYE',
    brandTitle: 'KANTEI',
    brandSub: '// EYE',
    toggleLabel: '日本語',
    toggleAria: '切換至日文模式',
    statusLoading: 'OPTICS INIT',
    statusError: 'OFFLINE',
    statusLive: 'LIVE',
    mirrorTitle: 'Mirror / 鏡像',
    flipTitle: 'Switch camera / 切換鏡頭',
    sfxOnTitle: 'SFX ON（點擊靜音）',
    sfxOffTitle: 'SFX OFF（點擊開啟）',
    demoBtn: 'Sim',
    openCameraBtn: '開鏡頭',
    entryTitle: 'KANTEI // EYE',
    entryDesc:
      '空間光學 Operator Telemetry HUD — 3D 網格姿態追蹤、語音 / 手勢操控，並可直接接入 CV、PDF、JD×CV 同 GitHub 數據。',
    entryStartBtn: '啟動光學鏡頭',
    entryDemoBtn: '進入模擬視界',
    entryPhotoBtn: '匯入相片分析',
    entryNote: '100% 瀏覽器本地運算 · 不會上傳人面影像 · 能力數據來自明確輸入而非面相推測',
    sharedToast: '已載入外部共享 Telemetry 卡',
    savedToast: '已登錄至 INDEX 編隊',
    photoLabel: '選擇單人或團體相片',
    photoPickBtn: '選擇相片（Photo）',
    photoNoFaces: '未偵測到清晰目標輪廓，仍可直接切換卡片與輸出 PNG。',
    photoHint: '本地掃描相片內所有目標（最多 8 人），點擊任意框切換並輸出實景 PNG。',
    photoLoading: '建立空間錨點中…',
    photoExitBtn: '換相',
    exprBtnOff: '姿態 Buff',
    exprBtnLoading: '載入網格…',
    exprBtnError: '模型離線',
    meshBtn: '3D 網格',
    meshLoading: '校準網格…',
    voiceBtn: '語音指令',
    voiceListening: '聽取中…',
    voiceUnsupported: '此瀏覽器不支援語音辨識（建議用 Chrome / Safari）。',
    handBtn: '手勢操控',
    handLoading: '載入手勢…',
    handHoldLabel: 'CAPTURE',
    bootStages: ['OPTICS CALIBRATING', 'DEPTH VECTOR LOCKED', 'TELEMETRY ONLINE'],
    qrScanBtn: '掃 QR 證',
    qrScanActive: '對準 QR 證…',
    qrBadgeLoaded: '已載入授權 QR Telemetry 卡',
    mirrorShort: '鏡像',
    pillShort: {
      mesh: '網格',
      expr: '姿態',
      voice: '語音',
      hand: '手勢',
      qr: 'QR',
      mirror: '鏡像',
    },
    pdfUploadBtn: '上傳 PDF CV',
    pdfReading: '解析 PDF 中…',
    pdfErr: '未能抽取 PDF 文字（掃描圖片 PDF 暫不支援）。',
    actionPlanTitle: '強化路線 / 面試追問',
    rosterTabScorecard: '評分表',
    csvImportBtn: '匯入 CSV 團隊',
    csvErrorFormat: 'CSV 格式錯誤：需要表頭（含 name / 姓名）及至少一行成員數據。',
    csvImportedToast: (count) => `已批次登錄 ${count} 個團隊節點`,
    scorecardRoleLabel: '職位 / Role',
    scorecardNotesLabel: '觀察與風險備註',
    scorecardNotesPlaceholder: '記錄面試亮點、潛在風險或 follow-up 驗證題…',
    scorecardSaveBtn: '生成並登錄',
    scorecardCopyMdBtn: '複製 Markdown',
    scorecardCopiedBtn: '已複製',
    importTabAi: 'AI (BYOK)',
    aiProviderLabel: 'AI Provider',
    aiKeyLabel: 'API Key（僅存於本地瀏覽器）',
    aiKeyPlaceholder: '貼上 Gemini 或 OpenAI API Key',
    aiModelLabel: 'Model',
    aiClearKeyBtn: '清除 Key',
    aiHint: '瀏覽器直呼 API，不經第三方伺服器；會同步生成 3 條客製化面試追問。',
    aiBtn: '執行 AI 解析',
    aiLoading: '推演解析中…',
    aiMissingKey: '請先輸入 API Key。',
    aiRequestErr: 'API 呼叫失敗，請檢查 Key、CORS 或額度。',
    aiParseErr: '未能將 AI 回應解析為 JSON。',
    qrModeCard: 'Telemetry QR',
    qrModeVcard: 'vCard 名片',
    vcardDownloadBtn: '下載 .vcf',
    vcardOrgLabel: '公司 / 組織',
    vcardTitleLabel: '職稱',
    vcardEmailLabel: 'Email',
    vcardUrlLabel: 'LinkedIn / 網站',
    vcardGithubLabel: 'GitHub',
    errNoGetUserMedia:
      '未能開啟鏡頭。手機測試請用 HTTPS（GitHub Pages 或 npm run dev:mobile）並授權鏡頭。',
    errPermissionDenied: '鏡頭權限被拒。請喺瀏覽器設定允許，或先進入模擬視界。',
    errNoCamera: '偵測唔到可用鏡頭，你可以直接進入模擬視界。',
    searchingFace: 'SCANNING FOR TARGET…',
    demoTargetLabel: 'SIM NODE LOCKED',
    tapTargetHint: 'LOCK',
    dockReroll: '重測',
    dockOptics: '實測',
    dockProfile: '檔案',
    dockPresets: '編隊',
    dockQuiz: '校準',
    dockImport: '匯入',
    dockCapture: '快照',
    trajectoryTitle: '12 / 24 個月潛力軌跡',
    opticsChip: 'OPTICS · 實時光學實測',
    opticsTitle: 'Live Optical Telemetry',
    opticsSub: '非隨機 · 鏡頭即時量測（不推測性格或能力）',
    opticsNotice: '未綁定真實 CV / GitHub。以上係即時視線、穩定度、採光同表情動態實測。',
    opticsWaiting: '對準鏡頭以啟動即時量測…',
    opticsBindBtn: '綁定真實資料（CV / GitHub / QR）',
    opticsDemoTag: 'DEMO DATA',
    opticsLabels: {
      gaze: '視線',
      stability: '穩定',
      lighting: '採光',
      expression: '動態',
    },
    opticsExprStates: {
      neutral: '平穩',
      smile: '微笑',
      focused: '聚焦',
      speaking: '開口',
      animated: '高動態',
    },
    opticsFraming: {
      centered: '構圖置中',
      'shift-left': '稍微向右移',
      'shift-right': '稍微向左移',
      'too-close': '距離過近',
      'too-far': '距離偏遠',
      'low-light': '面光偏暗',
    },
    coachTitle: '語速 / 停頓教練（面試實測）',
    coachStart: '開咪實測',
    coachStop: '停止',
    coachUnsupported: '此瀏覽器不支援即時語音教練。',
    coachPaceLabels: {
      idle: '待命',
      slow: '偏慢',
      optimal: '理想',
      fast: '偏快',
    },
    historyTitle: '多日 Optical Telemetry 趨勢',
    historyDays: (n) => `${n} 日紀錄`,
    ghDeepLinkLoading: (u) => `載入 GitHub @${u}…`,
    ghDeepLinkLoaded: (u) => `已由連結載入 @${u}`,
    quickLookupLabel: '公開資料快速搜尋（手動輸入）',
    quickLookupHint: '不作人臉辨識；僅依你主動輸入的姓名或帳號開啟公開頁面搜尋。',
    glassModeTitle: 'Waveguide 鏡片模式（極簡單色綠）',
    nfcTitle: 'NFC 貼紙設定（iPhone / Android 免 App 即碰即開）',
    nfcDesc: '用 NFC Tools 將此網址寫入 NTAG213/215 貼紙（Record Type: URL）。別人手機一碰即直連你嘅 live 視界。',
    nfcCopyBtn: '複製 NFC URL',
    nfcCopiedBtn: '已複製',
    proximityTitle: '近場感測實驗開關（Web NFC / BLE Beacon）',
    nfcReadBtn: 'Web NFC 讀卡',
    nfcReading: '請靠近 NFC 貼紙…',
    bleScanBtn: 'BLE 掃描 (gh:/kantei:)',
    bleHint: '支援廣播名稱前綴為 gh:<user> 或 kantei:<user> 嘅 BLE 胸章 / ESP32。',
    proximityIosNote: 'iPhone Safari 唔支援網頁版 NFC / BLE；iOS 請直接用系統輕碰寫咗 #gh= 嘅 NFC 貼紙自動開啟。',
    proximityEmpty: '未偵測到有效 KANTEI / GitHub 記錄。',
    menuBtn: '控制台',
    menuTitle: 'OPTICS // 系統控制台',
    menuSensors: '光學與感測器',
    menuTools: '數據與工具',
    rosterTabPresets: '範本檔案',
    rosterTabSaved: 'INDEX 編隊',
    rosterTabDuo: '雙核相性',
    rosterEmpty: '未有已登錄節點。喺卡片按「+ 登錄」或匯入 CV / GitHub 後儲存。',
    rosterSaveBtn: '+ 登錄',
    rosterSavedBtn: '已登錄',
    rosterDeleteAria: '移除節點',
    rosterTeamAvgAmb: '平均 DRIFT',
    duoPickA: 'NODE A',
    duoPickB: 'NODE B',
    duoSynergy: '互補指數',
    duoAmbDelta: 'DRIFT 差值',
    duoNeedTwo: '至少需要 2 個節點先可對比',
    importTabJd: 'JD×CV',
    importTabPhoto: '相片',
    jdLabel: '貼上 Job Description (JD)',
    jdPlaceholder: '貼上職位要求（職責、必備技術、年資）…',
    jdCvLabel: '貼上 CV / 履歷摘要',
    jdBtn: '計算 JD×CV 適性',
    jdTooShort: 'JD 同 CV 至少各需 16 個字元。',
    captureTabPng: 'PNG 快照',
    captureTabQr: 'QR 連結',
    captureTabBio: 'Bio 匯出',
    qrHint: '零後端！資料壓縮於 #card=... 網址內，掃 QR 或開連結即刻還原卡片。',
    qrCopyLink: '複製連結',
    qrCopied: '已複製',
    bioGithubTitle: 'GitHub README Markdown',
    bioLinkedInTitle: 'LinkedIn / 簡介短文',
    bioCopyBtn: '複製',
    bioCopiedBtn: '已複製',
    hudAriaPrefix: 'Telemetry 讀數',
    hudExpand: '展開數據',
    hudCollapse: '收合',
    overallLabel: 'TIER',
    overallTitle: '綜合上限向量',
    legendCurrent: '現況 Current',
    legendPotential: '預測上限 Projected',
    ambitionLabel: 'DRIFT 偏離指數',
    aptitudeAria: '領域向量',
    statLabels: {
      leadership: { main: '指揮', en: 'CMD' },
      valor: { main: '執行', en: 'VEL' },
      intellect: { main: '推演', en: 'STR' },
      politics: { main: '槓桿', en: 'LEV' },
    },
    aptitudeLabels: {
      infantry: { main: '系統', en: 'SYS' },
      cavalry: { main: '產品', en: 'PRD' },
      archer: { main: '增長', en: 'GTM' },
      magic: { main: 'AI・研發', en: 'LAB' },
    },
    sourceLabels: {
      preset: 'ARCHETYPE · 範本',
      random: 'SYNTH · 模擬重測',
      quiz: 'CALIBRATION · 校準',
      json: 'JSON · 外部匯入',
      text: 'CV / BIO · 本地解析',
      github: 'GITHUB · 公開訊號',
      jd: 'JD × CV · 適性匹配',
      csv: 'CSV · 團隊批次',
      scorecard: 'SCORECARD · 面試評分',
      ai: 'AI (BYOK) · 深度解析',
    },
    ambitionBadges: {
      critical: { main: '極高 · 隨時單飛', en: 'CRITICAL' },
      high: { main: '偏高 · 獵頭雷達鎖定', en: 'ELEVATED' },
      mid: { main: '浮動 · 需足夠槓桿', en: 'MODERATE' },
      low: { main: '穩定 · 低流失風險', en: 'NOMINAL' },
    },
    closeAria: '關閉',
    presetEyebrow: 'INDEX // 編隊與對比',
    presetTitle: '揀一個 Operator 範本',
    presetAmbPrefix: 'DRIFT',
    quizEyebrow: 'CALIBRATION // 4題校準',
    quizNameHeading: '目標代號',
    quizStepHeading: (step, total) => `校準步驟 ${step} / ${total}`,
    quizNameLabel: '輸入代號或姓名（可留空）',
    quizNamePlaceholder: '例如：Alex / Operator-07',
    quizNameHint: '4 條決策傾向問題，即時推算四軸向量與 DRIFT 軌跡。',
    quizStartBtn: '開始校準',
    quizRestartBtn: '重置',
    quizPrevBtn: '上一步',
    quizDefaultName: 'Operator-01',
    importEyebrow: 'DATA INGEST // 數據匯入',
    importTitle: '接入真實資料轉 Telemetry 卡',
    importTabText: 'CV / Bio',
    importTabGithub: 'GitHub',
    importTabJson: 'JSON',
    importTextNameLabel: '目標名稱（留空自動提取）',
    importTextNamePlaceholder: '例如：Alex Chen',
    importTextPlaceholder:
      '貼上 LinkedIn About、CV 摘要或簡介（中/英/日文）…\n例如：5+ years building distributed TypeScript & AI agent platforms, led team of 6 engineers, launched B2B SaaS.',
    importTextHint: '100% 本地關鍵字 rubric 計算，文字不會離開你的裝置。',
    importTextBtn: '解析並寫入 HUD',
    importTextTooShort: '內容太短，請貼至少 16 個字元。',
    githubLabel: 'GitHub Username 或 URL',
    githubPlaceholder: '例如：Hercules03',
    githubHint: '直接讀取 GitHub 公開 API（repos / stars / followers / languages），無需登入。',
    githubBtn: '掃描 GitHub 訊號',
    githubLoading: '讀取公開數據中…',
    githubInvalidUser: '無效 GitHub username。',
    githubNotFound: '搵唔到呢個 GitHub 帳號。',
    githubRateLimit: 'GitHub 公開 API 暫時觸及上限，請稍後再試。',
    githubNetworkErr: '無法連線到 GitHub API。',
    importHint: '統一 JSON schema，方便未來接入任何 HR / CRM / Engineering 數據源。',
    importCopyBtn: '複製 JSON',
    importCopiedBtn: '已複製',
    importApplyBtn: '寫入 HUD',
    importClipboardErr: '未能自動複製，請手動全選複製。',
    importInvalidFallback: '無效資料',
    importJsonErrors: {
      syntax: 'JSON 語法錯誤（請檢查括號或逗號）。',
      root: 'JSON 根節點必須係 object。',
      name: '缺少必填欄位 "name"。',
      stats: 'stats 必須包含 leadership、valor、intellect、politics（各含 { current, max }）。',
    },
    jsonFallbackTitle: '自訂節點',
    jsonFallbackTrait: '自訂訊號',
    jsonFallbackTraitDesc: '由外部 JSON schema 匯入。',
    jsonFallbackApt: '領域',
    captureEyebrow: 'SNAPSHOT // 輸出與分享',
    captureTitle: 'Telemetry 快照已生成',
    captureLoading: '合成 1080×1350 高清 PNG 中…',
    captureError: '生成 PNG 失敗，請再試一次。',
    captureShareBtn: '直接分享',
    captureDownloadBtn: '下載 PNG',
    captureRetakeBtn: '返回',
    captureHint: '手機可按「直接分享」或長按圖片存相簿。',
    exportFooterNote: 'KANTEI // EYE · LOCAL OPTICS',
  },
  ja: {
    htmlLang: 'ja',
    docTitle: 'KANTEI // EYE',
    brandTitle: 'KANTEI',
    brandSub: '// EYE',
    toggleLabel: '繁中',
    toggleAria: '繁體中文・英語モードへ切替',
    statusLoading: 'OPTICS INIT',
    statusError: 'OFFLINE',
    statusLive: 'LIVE',
    mirrorTitle: 'ミラー反転',
    flipTitle: 'カメラ切替',
    sfxOnTitle: '効果音 ON（クリックで消音）',
    sfxOffTitle: '効果音 OFF（クリックで有効）',
    demoBtn: 'Sim',
    openCameraBtn: 'カメラ',
    entryTitle: 'KANTEI // EYE',
    entryDesc:
      '空間光学 Operator Telemetry HUD — 3D 顔メッシュ＆姿勢軸トラッキング、音声／ハンドジェスチャー操作、CV・PDF・JD×CV・GitHub データ連携。',
    entryStartBtn: '光学カメラを起動',
    entryDemoBtn: 'シミュレーション起動',
    entryPhotoBtn: '写真を解析',
    entryNote: '100% 端末内ローカル処理 · 顔画像は送信せず、顔形から能力や性格は推定しません',
    sharedToast: '共有 Telemetry カードを読込済',
    savedToast: 'INDEX 編隊に登録しました',
    photoLabel: '個人または集合写真を選択',
    photoPickBtn: '写真を選ぶ',
    photoNoFaces: '明確な対象を検出できませんでしたが、カード表示と PNG 出力は利用できます。',
    photoHint: '端末内で写真内の対象（最大8名）を検出し、タップで切替・PNG出力できます。',
    photoLoading: '空間アンカー構築中…',
    photoExitBtn: '写真変更',
    exprBtnOff: '姿勢バフ',
    exprBtnLoading: 'メッシュ読込…',
    exprBtnError: 'オフライン',
    meshBtn: '3D メッシュ',
    meshLoading: '校正中…',
    voiceBtn: '音声コマンド',
    voiceListening: '待機中…',
    voiceUnsupported: 'このブラウザは音声認識非対応です（Chrome / Safari 推奨）。',
    handBtn: '手勢操作',
    handLoading: '手勢読込…',
    handHoldLabel: 'CAPTURE',
    bootStages: ['OPTICS CALIBRATING', 'DEPTH VECTOR LOCKED', 'TELEMETRY ONLINE'],
    qrScanBtn: 'QR証スキャン',
    qrScanActive: 'QR証をかざす…',
    qrBadgeLoaded: '公開 QR Telemetry カード読込完了',
    mirrorShort: '反転',
    pillShort: {
      mesh: '網格',
      expr: '姿勢',
      voice: '音声',
      hand: '手勢',
      qr: 'QR',
      mirror: '反転',
    },
    pdfUploadBtn: 'PDF 履歴書読込',
    pdfReading: 'PDF 解析中…',
    pdfErr: 'PDF テキスト抽出に失敗しました（スキャン画像 PDF は非対応）。',
    actionPlanTitle: '強化ロードマップ / 面接質問',
    rosterTabScorecard: '評価表',
    csvImportBtn: 'CSV チーム取込',
    csvErrorFormat: 'CSV 形式エラー：ヘッダー（name / 名前 必須）と1行以上のデータが必要です。',
    csvImportedToast: (count) => `${count} 件のチームノードを一括登録しました`,
    scorecardRoleLabel: '職種 / Role',
    scorecardNotesLabel: '所見・リスクメモ',
    scorecardNotesPlaceholder: '強み・懸念点・次回検証トピックを記録…',
    scorecardSaveBtn: '生成して登録',
    scorecardCopyMdBtn: 'Markdownコピー',
    scorecardCopiedBtn: 'コピー済',
    importTabAi: 'AI (BYOK)',
    aiProviderLabel: 'AI Provider',
    aiKeyLabel: 'API Key（端末内のみ保存）',
    aiKeyPlaceholder: 'Gemini / OpenAI API Key',
    aiModelLabel: 'モデル',
    aiClearKeyBtn: 'Key削除',
    aiHint: 'ブラウザから直接 API を呼び出します。面接質問3件も同時生成。',
    aiBtn: 'AI 解析を実行',
    aiLoading: '推論解析中…',
    aiMissingKey: 'API Key を入力してください。',
    aiRequestErr: 'API 呼び出し失敗。Key・CORS・上限を確認してください。',
    aiParseErr: 'AI 応答を JSON として解析できませんでした。',
    qrModeCard: 'Telemetry QR',
    qrModeVcard: 'vCard 名刺',
    vcardDownloadBtn: '.vcf 保存',
    vcardOrgLabel: '会社 / 組織',
    vcardTitleLabel: '役職',
    vcardEmailLabel: 'Email',
    vcardUrlLabel: 'LinkedIn / Web',
    vcardGithubLabel: 'GitHub',
    errNoGetUserMedia:
      'カメラを起動できませんでした。スマホ確認は HTTPS（GitHub Pages または npm run dev:mobile）を使用してください。',
    errPermissionDenied: 'カメラ権限が拒否されました。設定で許可するかシミュレーションをご利用ください。',
    errNoCamera: '利用可能なカメラが見つかりません。シミュレーションをご利用ください。',
    searchingFace: 'SCANNING FOR TARGET…',
    demoTargetLabel: 'SIM NODE LOCKED',
    tapTargetHint: 'LOCK',
    dockReroll: '再計測',
    dockOptics: '実測',
    dockProfile: 'プロフ',
    dockPresets: 'INDEX',
    dockQuiz: '校正',
    dockImport: '取込',
    dockCapture: '出力',
    trajectoryTitle: '12 / 24ヶ月 潜在軌道',
    opticsChip: 'OPTICS · 実時間計測',
    opticsTitle: 'Live Optical Telemetry',
    opticsSub: '非ランダム · 実カメラ計測（性格・能力推定なし）',
    opticsNotice: 'CV / GitHub 未連携。視線・安定性・照明・表情動作の実測値のみ表示。',
    opticsWaiting: 'カメラに顔を向けると計測開始…',
    opticsBindBtn: '実データ連携（CV / GitHub / QR）',
    opticsDemoTag: 'DEMO DATA',
    opticsLabels: {
      gaze: '視線',
      stability: '安定',
      lighting: '照明',
      expression: '動態',
    },
    opticsExprStates: {
      neutral: '安定',
      smile: '笑顔',
      focused: '集中',
      speaking: '発話',
      animated: '高動態',
    },
    opticsFraming: {
      centered: '中央良好',
      'shift-left': '少し右へ',
      'shift-right': '少し左へ',
      'too-close': '近すぎます',
      'too-far': '遠すぎます',
      'low-light': '光量不足',
    },
    coachTitle: '話速・間合いコーチ（実測）',
    coachStart: '計測開始',
    coachStop: '停止',
    coachUnsupported: 'このブラウザは音声コーチ非対応です。',
    coachPaceLabels: {
      idle: '待機',
      slow: 'ゆっくり',
      optimal: '最適',
      fast: '早口',
    },
    historyTitle: '複数日 Optical Telemetry 推移',
    historyDays: (n) => `${n}日分`,
    ghDeepLinkLoading: (u) => `GitHub @${u} 読込中…`,
    ghDeepLinkLoaded: (u) => `リンクから @${u} を読込済`,
    quickLookupLabel: '公開プロフィール検索（手動入力）',
    quickLookupHint: '顔認識による個人特定は行わず、入力した公開名・IDの検索のみ開きます。',
    glassModeTitle: 'Waveguide レンズモード（単色グリーン）',
    nfcTitle: 'NFC ステッカー設定（アプリ不要で即起動）',
    nfcDesc: 'NFC Tools でこの URL を NTAG213/215 へ書き込み（URL レコード）。かざすだけで即ライブ連携。',
    nfcCopyBtn: 'NFC URL コピー',
    nfcCopiedBtn: 'コピー済',
    proximityTitle: '近接センサー実験（Web NFC / BLE Beacon）',
    nfcReadBtn: 'Web NFC 読取',
    nfcReading: 'NFC タグをかざしてください…',
    bleScanBtn: 'BLE スキャン (gh:/kantei:)',
    bleHint: '名前プレフィックス gh:<user> / kantei:<user> の BLE バッジに対応。',
    proximityIosNote: 'iPhone Safari は Web NFC / BLE 非対応です。iOS は #gh= URL を書いた NFC タグをかざして起動してください。',
    proximityEmpty: '有効な KANTEI / GitHub データが見つかりません。',
    menuBtn: 'メニュー',
    menuTitle: 'OPTICS // システム制御',
    menuSensors: '光学・センサー',
    menuTools: 'データ・ツール',
    rosterTabPresets: '範本',
    rosterTabSaved: 'INDEX',
    rosterTabDuo: '相性',
    rosterEmpty: '登録済みノードがありません。「+ 登録」または CV / GitHub 取込で追加できます。',
    rosterSaveBtn: '+ 登録',
    rosterSavedBtn: '登録済',
    rosterDeleteAria: 'ノード削除',
    rosterTeamAvgAmb: '平均 DRIFT',
    duoPickA: 'NODE A',
    duoPickB: 'NODE B',
    duoSynergy: '補完指数',
    duoAmbDelta: 'DRIFT 差',
    duoNeedTwo: '比較には 2 ノード以上必要です',
    importTabJd: 'JD×CV',
    importTabPhoto: '写真',
    jdLabel: '求人票（JD）を貼り付け',
    jdPlaceholder: '業務内容・必須スキル・年数要件を貼り付け…',
    jdCvLabel: '職務経歴書（CV）を貼り付け',
    jdBtn: 'JD×CV 適合度を算出',
    jdTooShort: 'JD と CV はそれぞれ16文字以上入力してください。',
    captureTabPng: 'PNG 出力',
    captureTabQr: 'QR 共有',
    captureTabBio: 'Bio 文章',
    qrHint: 'サーバー不要！データは URL #card=... に圧縮され、QR やリンクで即復元できます。',
    qrCopyLink: 'リンクをコピー',
    qrCopied: 'コピー済',
    bioGithubTitle: 'GitHub README Markdown',
    bioLinkedInTitle: 'LinkedIn / 紹介文',
    bioCopyBtn: 'コピー',
    bioCopiedBtn: 'コピー済',
    hudAriaPrefix: 'Telemetry 読取',
    hudExpand: '詳細データ',
    hudCollapse: '閉じる',
    overallLabel: 'TIER',
    overallTitle: '総合上限ベクトル',
    legendCurrent: '現在値 Current',
    legendPotential: '予測上限 Projected',
    ambitionLabel: 'DRIFT 逸脱指数',
    aptitudeAria: '領域ベクトル',
    statLabels: {
      leadership: { main: '指揮', en: 'CMD' },
      valor: { main: '実行', en: 'VEL' },
      intellect: { main: '戦略', en: 'STR' },
      politics: { main: '交渉', en: 'LEV' },
    },
    aptitudeLabels: {
      infantry: { main: '系統', en: 'SYS' },
      cavalry: { main: '製品', en: 'PRD' },
      archer: { main: '成長', en: 'GTM' },
      magic: { main: 'AI・研究', en: 'LAB' },
    },
    sourceLabels: {
      preset: 'ARCHETYPE · 範本',
      random: 'SYNTH · 再計測',
      quiz: 'CALIBRATION · 校正',
      json: 'JSON · 外部入力',
      text: 'CV / BIO · ローカル解析',
      github: 'GITHUB · 公開データ',
      jd: 'JD × CV · 適合度',
      csv: 'CSV · チーム一括',
      scorecard: 'SCORECARD · 面接評価',
      ai: 'AI (BYOK) · 詳細解析',
    },
    ambitionBadges: {
      critical: { main: '極高 · 独立秒読み', en: 'CRITICAL' },
      high: { main: '高め · 移籍レーダー反応', en: 'ELEVATED' },
      mid: { main: '変動 · 裁量設計が必要', en: 'MODERATE' },
      low: { main: '安定 · 低離脱リスク', en: 'NOMINAL' },
    },
    closeAria: '閉じる',
    presetEyebrow: 'INDEX // 編隊と対比',
    presetTitle: 'Operator 範本を選択',
    presetAmbPrefix: 'DRIFT',
    quizEyebrow: 'CALIBRATION // 4問校正',
    quizNameHeading: '対象コードネーム',
    quizStepHeading: (step, total) => `校正ステップ ${step} / ${total}`,
    quizNameLabel: 'コードネームまたは名前（空欄可）',
    quizNamePlaceholder: '例：Alex / Operator-07',
    quizNameHint: '4つの意思決定プロンプトから四軸ベクトルと DRIFT を算出します。',
    quizStartBtn: '校正スタート',
    quizRestartBtn: 'リセット',
    quizPrevBtn: '戻る',
    quizDefaultName: 'Operator-01',
    importEyebrow: 'DATA INGEST // データ取込',
    importTitle: '実データから Telemetry 生成',
    importTabText: 'CV / Bio',
    importTabGithub: 'GitHub',
    importTabJson: 'JSON',
    importTextNameLabel: '対象名（空欄なら自動抽出）',
    importTextNamePlaceholder: '例：Alex Chen',
    importTextPlaceholder:
      'LinkedIn 自己紹介や職務経歴書を貼り付け（日・英・中OK）…\n例：5年以上の分散システム／AIエージェント設計、6名チームリード、B2B SaaS 立ち上げ。',
    importTextHint: '100% 端末内キーワード基準。入力文は外部送信されません。',
    importTextBtn: '解析して HUD へ反映',
    importTextTooShort: '16文字以上のテキストを入力してください。',
    githubLabel: 'GitHub ユーザー名 または URL',
    githubPlaceholder: '例：Hercules03',
    githubHint: 'GitHub 公開 API（repos / stars / followers / languages）を直接取得。ログイン不要。',
    githubBtn: 'GitHub シグナル取得',
    githubLoading: '公開データ取得中…',
    githubInvalidUser: '無効な GitHub ユーザー名です。',
    githubNotFound: '該当アカウントが見つかりません。',
    githubRateLimit: 'API 上限到達。時間を置いて再試行してください。',
    githubNetworkErr: 'GitHub API へ接続できませんでした。',
    importHint: '統一 JSON スキーマで外部 HR / CRM / 開発基盤と接続可能。',
    importCopyBtn: 'JSONをコピー',
    importCopiedBtn: 'コピー済',
    importApplyBtn: 'HUDへ反映',
    importClipboardErr: '自動コピーに失敗しました。手動で選択してコピーしてください。',
    importInvalidFallback: '無効データ',
    importJsonErrors: {
      syntax: 'JSON 構文エラーです。',
      root: 'ルートは JSON object である必要があります。',
      name: '必須フィールド "name" がありません。',
      stats: 'stats には leadership・valor・intellect・politics（各 { current, max }）が必要です。',
    },
    jsonFallbackTitle: 'カスタムノード',
    jsonFallbackTrait: 'カスタムシグナル',
    jsonFallbackTraitDesc: '外部 JSON スキーマから取込済。',
    jsonFallbackApt: '領域',
    captureEyebrow: 'SNAPSHOT // 出力と共有',
    captureTitle: 'Telemetry スナップショット完了',
    captureLoading: '1080×1350 高精細 PNG 合成中…',
    captureError: 'PNG 生成に失敗しました。',
    captureShareBtn: '共有する',
    captureDownloadBtn: 'PNG 保存',
    captureRetakeBtn: '戻る',
    captureHint: 'スマホでは「共有する」または画像長押しで保存できます。',
    exportFooterNote: 'KANTEI // EYE · LOCAL OPTICS',
  },
};
