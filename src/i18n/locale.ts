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
  demoBtn: string;
  openCameraBtn: string;
  entryTitle: string;
  entryDesc: string;
  entryStartBtn: string;
  entryDemoBtn: string;
  entryNote: string;
  errNoGetUserMedia: string;
  errPermissionDenied: string;
  errNoCamera: string;
  searchingFace: string;
  demoTargetLabel: string;
  dockReroll: string;
  dockPresets: string;
  dockQuiz: string;
  dockImport: string;
  hudAriaPrefix: string;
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
    demoBtn: 'Demo',
    openCameraBtn: '開鏡頭',
    entryTitle: '鑑定眼 Appraisal Eye',
    entryDesc:
      '跟住人面飄浮嘅深藍全息鑑定面板 — 今日係娛樂 prototype，未來可直接駁入 CV、GitHub 或團隊 skill matrix。',
    entryStartBtn: '開啟鑑定鏡頭',
    entryDemoBtn: '先玩演示 Demo',
    entryNote: '純本地人面定位 · 唔會儲存或上傳相片 · 亦唔會靠樣貌推斷真實性格',
    errNoGetUserMedia:
      '瀏覽器未能開啟鏡頭。手機測試請用 HTTPS（npm run dev:mobile）並喺 Safari/Chrome 授權鏡頭。',
    errPermissionDenied: '鏡頭權限被拒絕。請喺瀏覽器設定允許鏡頭，或者先玩「演示模式 Demo」。',
    errNoCamera: '暫時搵唔到可用鏡頭，你可以直接玩「演示模式 Demo」。',
    searchingFace: '搵緊目標人面... Point at a face',
    demoTargetLabel: 'DEMO TARGET LOCKED',
    dockReroll: '再鑑定',
    dockPresets: '預設',
    dockQuiz: '4題測驗',
    dockImport: '匯入',
    hudAriaPrefix: '鑑定結果',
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
    importEyebrow: 'Data Boundary · JSON 匯入',
    importTitle: '駁入真實資料預覽',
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
    demoBtn: 'デモ',
    openCameraBtn: 'カメラ起動',
    entryTitle: '鑑定スキル Kantei Eye',
    entryDesc:
      '顔に追従する濃青ホログラム鑑定パネル — 今はエンタメ試作版、将来は職務経歴書・GitHub・チームスキル表をそのまま接続可能。',
    entryStartBtn: '鑑定カメラを起動',
    entryDemoBtn: 'デモを試す',
    entryNote: '端末内での顔位置検出のみ · 画像は保存・送信されず、顔から能力や性格は推定しません',
    errNoGetUserMedia:
      'カメラを起動できませんでした。スマホ確認は HTTPS（npm run dev:mobile）でアクセスして権限を許可してください。',
    errPermissionDenied: 'カメラ権限が拒否されました。ブラウザ設定で許可するか、デモをお試しください。',
    errNoCamera: '利用可能なカメラが見つかりません。デモモードをご利用いただけます。',
    searchingFace: '対象を探索中… カメラに顔を映してください',
    demoTargetLabel: 'DEMO 対象ロック完了',
    dockReroll: '再鑑定',
    dockPresets: 'キャラ',
    dockQuiz: '4問診断',
    dockImport: 'JSON取込',
    hudAriaPrefix: '鑑定結果',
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
    importEyebrow: 'Data Boundary · JSON取込',
    importTitle: '実データ連携プレビュー',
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
  },
};
