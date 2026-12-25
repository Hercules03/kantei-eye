import { UI_TEXT, type Locale } from '../i18n/locale';
import type {
  AmbitionLevel,
  AppraisalProfile,
  AptitudeItem,
  QuizQuestion,
  Rank,
  StatKey,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getRank(score: number): Rank {
  if (score >= 90) return 'S';
  if (score >= 80) return 'A';
  if (score >= 68) return 'B';
  if (score >= 54) return 'C';
  if (score >= 40) return 'D';
  return 'E';
}

export function getOverallRank(profile: AppraisalProfile): Rank {
  const maxAvg =
    (profile.stats.leadership.max +
      profile.stats.valor.max +
      profile.stats.intellect.max +
      profile.stats.politics.max) /
    4;
  return getRank(maxAvg);
}

export function getAmbitionLevel(score: number): AmbitionLevel {
  if (score >= 85) return 'critical';
  if (score >= 68) return 'high';
  if (score >= 45) return 'mid';
  return 'low';
}

export function getAmbitionBadge(score: number, locale: Locale = 'zh'): { zh: string; en: string } {
  const level = getAmbitionLevel(score);
  const badge = UI_TEXT[locale].ambitionBadges[level];
  return { zh: badge.main, en: badge.en };
}

function buildAptitudes(
  ranks: Record<'infantry' | 'cavalry' | 'archer' | 'magic', Rank>,
  locale: Locale,
): AptitudeItem[] {
  const labels = UI_TEXT[locale].aptitudeLabels;
  return (['infantry', 'cavalry', 'archer', 'magic'] as const).map((key) => ({
    key,
    labelZh: labels[key].main,
    labelEn: labels[key].en,
    rank: ranks[key],
  }));
}

export const PRESET_PROFILES: AppraisalProfile[] = [
  {
    id: 'preset-stealth-staff',
    name: 'Stealth Staff Eng',
    titleZh: '隱形主力・高倍數交付',
    titleEn: '10x Low-Noise Builder',
    source: 'preset',
    sourceLabel: 'ARCHETYPE · 範本',
    rareTrait: {
      nameZh: '零噪音救火模組',
      nameEn: 'Silent Recovery',
      tier: 'S',
      description: '平時唔佔發言時間，Launch 前 2 小時獨力清晒 P0 故障。',
    },
    stats: {
      leadership: { current: 54, max: 91 },
      valor: { current: 72, max: 96 },
      intellect: { current: 76, max: 97 },
      politics: { current: 42, max: 78 },
    },
    ambition: {
      score: 79,
      tagline: '「產出係隊內中位數 2.1×；LinkedIn 隱形 Open-to-Work 長期在線」',
      badgeLabelZh: '偏高 · 獵頭雷達鎖定',
      badgeLabelEn: 'ELEVATED',
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'B', archer: 'C', magic: 'S' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-narrative-architect',
    name: 'Narrative Strategist',
    titleZh: '敘事架構・簡報槓桿',
    titleEn: 'Deck & Leverage Architect',
    source: 'preset',
    sourceLabel: 'ARCHETYPE · 範本',
    rareTrait: {
      nameZh: '十秒收斂協定',
      nameEn: 'Signal Compression',
      tier: 'A',
      description: '60 分鐘嘅 alignment 會議，最後 90 秒三句收尾定案。',
    },
    stats: {
      leadership: { current: 66, max: 88 },
      valor: { current: 31, max: 54 },
      intellect: { current: 86, max: 98 },
      politics: { current: 79, max: 95 },
    },
    ambition: {
      score: 88,
      tagline: '「表面點頭同意，後台應該已經寫緊 spin-off 嘅 pitch deck」',
      badgeLabelZh: '極高 · 隨時單飛',
      badgeLabelEn: 'CRITICAL',
    },
    aptitudes: buildAptitudes({ infantry: 'D', cavalry: 'C', archer: 'A', magic: 'S' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-signal-allocator',
    name: 'Signal Allocator',
    titleZh: '編隊調度・人才識別',
    titleEn: 'High-Leverage Scout',
    source: 'preset',
    sourceLabel: 'ARCHETYPE · 範本',
    rareTrait: {
      nameZh: '非對稱識人眼',
      nameEn: 'Outlier Detection',
      tier: 'S',
      description: '單兵輸出唔算極端，但總係早市場一年搵齊最啱嘅核心組員。',
    },
    stats: {
      leadership: { current: 60, max: 94 },
      valor: { current: 36, max: 52 },
      intellect: { current: 54, max: 79 },
      politics: { current: 64, max: 90 },
    },
    ambition: {
      score: 26,
      tagline: '「零政治內耗，核心目標只有兩個：搵對人、ship 啱嘢」',
      badgeLabelZh: '穩定 · 低流失風險',
      badgeLabelEn: 'NOMINAL',
    },
    aptitudes: buildAptitudes({ infantry: 'C', cavalry: 'B', archer: 'D', magic: 'C' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-scope-accelerator',
    name: 'Scope Accelerator',
    titleZh: '即時加碼・時程壓縮器',
    titleEn: 'Deadline Compression Lead',
    source: 'preset',
    sourceLabel: 'ARCHETYPE · 範本',
    rareTrait: {
      nameZh: '順手加埋呢個',
      nameEn: 'One More Feature',
      tier: 'A',
      description: '每當一句「順手改埋」出現，團隊當晚預計收工時間自動 +2 小時。',
    },
    stats: {
      leadership: { current: 71, max: 85 },
      valor: { current: 56, max: 74 },
      intellect: { current: 49, max: 66 },
      politics: { current: 83, max: 94 },
    },
    ambition: {
      score: 92,
      tagline: '「你剛 push 完 PR，佢已經喺董事會 slide 貼上『下季重點成果』」',
      badgeLabelZh: '極高 · 隨時單飛',
      badgeLabelEn: 'CRITICAL',
    },
    aptitudes: buildAptitudes({ infantry: 'B', cavalry: 'S', archer: 'B', magic: 'D' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-caffeine-runtime',
    name: 'Caffeine Runtime',
    titleZh: '咖啡驅動・分段爆發型',
    titleEn: 'Thermal-Throttled Sprinter',
    source: 'preset',
    sourceLabel: 'ARCHETYPE · 範本',
    rareTrait: {
      nameZh: '雙倍濃縮超頻',
      nameEn: 'Espresso Overclock',
      tier: 'B',
      description: '10:00 前算力降頻至 48%，攝取 Iced Latte 後全軸暫時 +35%。',
    },
    stats: {
      leadership: { current: 48, max: 82 },
      valor: { current: 76, max: 92 },
      intellect: { current: 64, max: 88 },
      politics: { current: 52, max: 79 },
    },
    ambition: {
      score: 54,
      tagline: '「只要辦公區仲有穩定靚豆意式機，目前脫軌風險低於基線」',
      badgeLabelZh: '浮動 · 需足夠槓桿',
      badgeLabelEn: 'MODERATE',
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'A', archer: 'C', magic: 'B' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
];

const PRESET_PROFILES_JA: AppraisalProfile[] = [
  {
    ...PRESET_PROFILES[0],
    titleZh: 'ステルス主力・高倍率実装',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '無音リカバリー',
      nameEn: 'Silent Recovery',
      tier: 'S',
      description: '普段は発言少なめだが、リリース2時間前に単独で P0 障害を解消する。',
    },
    ambition: {
      ...PRESET_PROFILES[0].ambition,
      tagline: '「出力はチーム中央値の2.1倍。転職通知はずっとステルスON」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.high.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.high.en,
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'B', archer: 'C', magic: 'S' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[1],
    titleZh: '戦略ナラティブ・資料レバレッジ',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '十秒収束プロトコル',
      nameEn: 'Signal Compression',
      tier: 'A',
      description: '60分の会議を最後の90秒・三行で綺麗に意思決定へ落とす。',
    },
    ambition: {
      ...PRESET_PROFILES[1].ambition,
      tagline: '「笑顔で合意しつつ、裏ではすでに独立用ピッチ資料を作成中」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.critical.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.critical.en,
    },
    aptitudes: buildAptitudes({ infantry: 'D', cavalry: 'C', archer: 'A', magic: 'S' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[2],
    titleZh: '編隊最適・人材検知',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '異常値スカウター',
      nameEn: 'Outlier Detection',
      tier: 'S',
      description: '自身の火力は控えめでも、市場より1年早く逸材を見抜いて組める。',
    },
    ambition: {
      ...PRESET_PROFILES[2].ambition,
      tagline: '「社内政治ゼロ。目的は2つ：最適人材を揃え、正しい物を ship する」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.low.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.low.en,
    },
    aptitudes: buildAptitudes({ infantry: 'C', cavalry: 'B', archer: 'D', magic: 'C' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[3],
    titleZh: '仕様拡張・納期圧縮機',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: 'ついでに追加しといて',
      nameEn: 'One More Feature',
      tier: 'A',
      description: '「ついでに」の一言ごとにチームの退勤予測が自動で +2h 延びる。',
    },
    ambition: {
      ...PRESET_PROFILES[3].ambition,
      tagline: '「PR マージ完了と同時に、役員スライドへ来季成果として掲載済」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.critical.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.critical.en,
    },
    aptitudes: buildAptitudes({ infantry: 'B', cavalry: 'S', archer: 'B', magic: 'D' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[4],
    titleZh: '珈琲駆動・間欠バースト型',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: 'ダブルショット過負荷',
      nameEn: 'Espresso Overclock',
      tier: 'B',
      description: '午前10時前はクロック48%。アイスラテ投与で全軸一時 +35%。',
    },
    ambition: {
      ...PRESET_PROFILES[4].ambition,
      tagline: '「社内に高品質エスプレッソマシンがある限り離脱確率は低い」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.mid.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.mid.en,
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'A', archer: 'C', magic: 'B' }, 'ja'),
  },
];

export function getPresetProfiles(locale: Locale): AppraisalProfile[] {
  return locale === 'ja' ? PRESET_PROFILES_JA : PRESET_PROFILES;
}

export function localizeProfile(profile: AppraisalProfile, locale: Locale): AppraisalProfile {
  if (profile.source === 'preset') {
    const matched = getPresetProfiles(locale).find((p) => p.id === profile.id);
    if (matched) return matched;
  }

  const text = UI_TEXT[locale];
  const badge = getAmbitionBadge(profile.ambition.score, locale);
  return {
    ...profile,
    sourceLabel:
      profile.source === 'json' ? profile.sourceLabel : text.sourceLabels[profile.source],
    ambition: {
      ...profile.ambition,
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes: profile.aptitudes.map((apt) => {
      const mapped = text.aptitudeLabels[apt.key];
      if (!mapped) return apt;
      return { ...apt, labelZh: mapped.main, labelEn: mapped.en };
    }),
  };
}

const RANDOM_TITLES: Record<Locale, Array<{ name: string; zh: string; en: string }>> = {
  zh: [
    { name: 'Node-X09', zh: '未標記潛力樣本', en: 'Unindexed Outlier' },
    { name: 'Latency Zero', zh: '省力極高效率型', en: 'Low-Friction Operator' },
    { name: 'Night Kernel', zh: '凌晨兩點峰值運算', en: '02:00 Peak Scheduler' },
    { name: 'Sync Survivor', zh: '三連會議無傷通過', en: 'Meeting Shielded' },
    { name: 'Signal Broker', zh: '跨部門情報路由器', en: 'Org Signal Router' },
    { name: 'First-Try Ship', zh: '零回滾直接上線', en: 'Zero-Rollback Deployer' },
    { name: '18:00 Process', zh: '準時斷線執行體', en: 'Hard-Cutoff Daemon' },
  ],
  ja: [
    { name: 'Node-X09', zh: '未分類・高潜在サンプル', en: 'Unindexed Outlier' },
    { name: 'Latency Zero', zh: '最小工数・高効率型', en: 'Low-Friction Operator' },
    { name: 'Night Kernel', zh: '午前2時ピーク稼働', en: '02:00 Peak Scheduler' },
    { name: 'Sync Survivor', zh: '3連続定例を無傷通過', en: 'Meeting Shielded' },
    { name: 'Signal Broker', zh: '社内情報ルーター', en: 'Org Signal Router' },
    { name: 'First-Try Ship', zh: '一発デプロイ成功体', en: 'Zero-Rollback Deployer' },
    { name: '18:00 Process', zh: '定時切断デーモン', en: 'Hard-Cutoff Daemon' },
  ],
};

const RANDOM_TRAITS: Record<
  Locale,
  Array<{ nameZh: string; nameEn: string; tier: 'S' | 'A' | 'B'; description: string }>
> = {
  zh: [
    { nameZh: '單行熱修復', nameEn: 'Single-Line Hotfix', tier: 'S', description: '改一行設定令成套分散式系統即刻回復正常。' },
    { nameZh: '極限壓縮衝刺', nameEn: 'Deadline Compression', tier: 'A', description: '距離 deadline 越近，思考吞吐量越接近物理極限。' },
    { nameZh: '資源雷達', nameEn: 'Perks Radar', tier: 'B', description: '茶水間一出現新補給，30 秒內自動定位抵達。' },
    { nameZh: '零延遲冷靜度', nameEn: 'Thermal Stability', tier: 'A', description: 'Production 著火時心跳讀數依然維持靜止水平。' },
    { nameZh: '邊界防禦協定', nameEn: 'Scope Deflector', tier: 'S', description: '用「不在今期 roadmap」反射 80% 突發插單。' },
    { nameZh: '無限重試耐心', nameEn: 'Graceful Retry', tier: 'A', description: '同一問題解釋第十次依然保持零錯誤語氣。' },
  ],
  ja: [
    { nameZh: '一行ホットフィックス', nameEn: 'Single-Line Hotfix', tier: 'S', description: 'たった1行の修正でシステム全体の稼働率を回復。' },
    { nameZh: '締切圧縮バースト', nameEn: 'Deadline Compression', tier: 'A', description: '期限が迫るほど処理スループットが物理限界へ接近。' },
    { nameZh: '補給検知レーダー', nameEn: 'Perks Radar', tier: 'B', description: '共有スペースの差し入れを30秒以内に高精度検知。' },
    { nameZh: '熱暴走ゼロ', nameEn: 'Thermal Stability', tier: 'A', description: '本番障害の最中でも心拍テレメトリが完全フラット。' },
    { nameZh: 'スコープ防壁', nameEn: 'Scope Deflector', tier: 'S', description: '「今期ロードマップ外」の一言で割り込みの80%を反射。' },
    { nameZh: '無限リトライ耐性', nameEn: 'Graceful Retry', tier: 'A', description: '同じ質問を10回聞かれてもレイテンシゼロで応答。' },
  ],
};

const HUMOR_TAGLINES: Record<Locale, Record<AmbitionLevel, string[]>> = {
  zh: {
    low: [
      '「只要有合理算力、自主權同少啲無意義 meeting，穩定率接近 99.9%」',
      '「連開 side project 嘅時間都用嚟補眠，零叛逃跡象」',
      '「最大 KPI 係準時閂機，避免不必要嘅宇宙熵增」',
    ],
    mid: [
      '「你唔知佢 GitHub 有兩個 private repo 默默 commit 緊」',
      '「加 10% 自主空間或更高規格螢幕即可校準軍心」',
      '「表面平靜，內部 log 已經記低晒所有甩鍋事件」',
    ],
    high: [
      '「下個 offer 加 15% 即刻切換軌道，DM 每日自動湧入」',
      '「個人作品集同 domain 已經買好，隨時可以 deploy」',
      '「要求佢頂多一輪 on-call 前，最好準備足夠誠意」',
    ],
    critical: [
      '「高警報：似乎已經瞄準隔壁 BU 嘅核心負責人位置」',
      '「隨時 spin-off！你喺白板講嘅每個 idea 佢已經備份咗」',
      '「手機常駐三個求職分頁，每次行開 15 分鐘都在通話面試」',
    ],
  },
  ja: {
    low: [
      '「裁量と無駄な会議削減さえ維持されれば稼働安定率99.9%」',
      '「副業するエネルギーは睡眠に配分。離脱兆候なし」',
      '「最大の目標は定時シャットダウンによるエントロピー削減」',
    ],
    mid: [
      '「非公開リポジトリで静かに2件プロトタイプを進行中」',
      '「裁量10%増か高品質モニター支給で即安定化」',
      '「静かに見えつつ、責任転嫁ログは時系列で完全記録済」',
    ],
    high: [
      '「提示+15%で即軌道変更。スカウト通知は常時アクティブ」',
      '「独自ドメイン取得＆ポートフォリオ公開準備完了」',
      '「急な夜間対応を依頼するなら相応の条件提示が必須」',
    ],
    critical: [
      '「高警戒：別事業の統括ポジションをすでに照準に捕捉」',
      '「スピンアウト秒読み。白板アイデアはすでにローカル保存済」',
      '「別タブで面談スケジュール調整中。離席15分は要注意」',
    ],
  },
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function rollRandomProfile(locale: Locale = 'zh'): AppraisalProfile {
  const persona = pick(RANDOM_TITLES[locale]);
  const trait = pick(RANDOM_TRAITS[locale]);
  const spikeStat = pick<StatKey>(['leadership', 'valor', 'intellect', 'politics']);

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: { current: 0, max: 0 },
    valor: { current: 0, max: 0 },
    intellect: { current: 0, max: 0 },
    politics: { current: 0, max: 0 },
  };

  (['leadership', 'valor', 'intellect', 'politics'] as StatKey[]).forEach((key) => {
    const isSpike = key === spikeStat;
    const current = isSpike ? randInt(48, 78) : randInt(28, 66);
    const gap = isSpike ? randInt(16, 40) : randInt(10, 30);
    stats[key] = {
      current,
      max: clamp(current + gap, current, 99),
    };
  });

  const ambitionScore = randInt(18, 97);
  const level = getAmbitionLevel(ambitionScore);
  const badge = getAmbitionBadge(ambitionScore, locale);

  return {
    id: makeId('roll'),
    name: persona.name,
    titleZh: persona.zh,
    titleEn: persona.en,
    source: 'random',
    sourceLabel: UI_TEXT[locale].sourceLabels.random,
    rareTrait: trait,
    stats,
    ambition: {
      score: ambitionScore,
      tagline: pick(HUMOR_TAGLINES[locale][level]),
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes: buildAptitudes(
      {
        infantry: getRank(randInt(32, 95)),
        cavalry: getRank(randInt(32, 95)),
        archer: getRank(randInt(32, 95)),
        magic: getRank(randInt(32, 95)),
      },
      locale,
    ),
    updatedAt: new Date().toISOString(),
  };
}

const QUIZ_QUESTIONS_ZH: QuizQuestion[] = [
  {
    id: 'q-crisis',
    promptZh: 'Launch 前夕突然爆出關鍵 P0 故障，你第一秒會做咩？',
    promptEn: 'Critical P0 hits right before launch. First action?',
    options: [
      {
        id: 'opt-lead',
        labelZh: '即刻拆分任務，同步決策層並鎖定優先級',
        labelEn: 'Coordinate owners & align execs',
        deltas: { leadership: 22, politics: 10, potentialBoost: 12, ambition: 8 },
      },
      {
        id: 'opt-solo',
        labelZh: '開 terminal 直接深入修補並驗證 deploy',
        labelEn: 'Head down, patch & ship solo',
        deltas: { valor: 26, intellect: 8, potentialBoost: 10, ambition: 4 },
      },
      {
        id: 'opt-root',
        labelZh: '定位根因並設計最低成本嘅架構繞路',
        labelEn: 'Isolate root cause & elegant bypass',
        deltas: { intellect: 26, potentialBoost: 14, ambition: 10 },
      },
      {
        id: 'opt-scope',
        labelZh: '同持份者談判分階段發布，保住核心 SLA',
        labelEn: 'Renegotiate rollout & protect SLA',
        deltas: { politics: 26, leadership: 6, potentialBoost: 8, ambition: 18 },
      },
    ],
  },
  {
    id: 'q-power',
    promptZh: '競爭團隊突然開出 +25% 報酬加更高自主權，你嘅真實反應？',
    promptEn: 'Rival team offers +25% comp and full autonomy. Real move?',
    options: [
      {
        id: 'opt-stay',
        labelZh: '只要現有 mission 同隊友夠強，暫不切換',
        labelEn: 'Stay if mission & team compound',
        deltas: { leadership: 6, politics: 4, ambition: -18 },
      },
      {
        id: 'opt-counter',
        labelZh: '整理成量化價值，直接重談現有股權／權限',
        labelEn: 'Leverage it to renegotiate scope/equity',
        deltas: { politics: 14, intellect: 8, ambition: 18 },
      },
      {
        id: 'opt-jump',
        labelZh: '無需多講，即刻啟動交接並跳過去',
        labelEn: 'Accept & switch trajectory fast',
        deltas: { valor: 10, ambition: 34 },
      },
      {
        id: 'opt-startup',
        labelZh: '兩間都唔去，直接自己開 repo 做新產品',
        labelEn: 'Skip both & spin up my own venture',
        deltas: { intellect: 12, leadership: 10, potentialBoost: 12, ambition: 40 },
      },
    ],
  },
  {
    id: 'q-leverage',
    promptZh: '如果要將你嘅個人槓桿放大 10 倍，你會揀邊種工具？',
    promptEn: 'Pick one multiplier to 10x your output.',
    options: [
      {
        id: 'opt-command',
        labelZh: '頂級人才調度網絡（全員協作零阻礙）',
        labelEn: 'Zero-friction elite squad network',
        deltas: { leadership: 18, politics: 6, potentialBoost: 8 },
      },
      {
        id: 'opt-blade',
        labelZh: '無限算力與自動部署流水線（純速度壓制）',
        labelEn: 'Infinite compute & auto-ship pipeline',
        deltas: { valor: 22, potentialBoost: 8 },
      },
      {
        id: 'opt-tome',
        labelZh: '高準確度模擬推演引擎（先睇 12 個月結果）',
        labelEn: 'High-fidelity 12-month simulation engine',
        deltas: { intellect: 22, potentialBoost: 10 },
      },
      {
        id: 'opt-seal',
        labelZh: '全球分發與資本對接渠道（話事即落地）',
        labelEn: 'Instant distribution & capital access',
        deltas: { politics: 22, leadership: 4, potentialBoost: 6 },
      },
    ],
  },
  {
    id: 'q-limit',
    promptZh: '你覺得自己目前只發揮咗幾多成真實輸出上限？',
    promptEn: 'How much of your actual ceiling is deployed today?',
    options: [
      {
        id: 'opt-hidden',
        labelZh: '未夠 40% — 環境同資源仲未解鎖我',
        labelEn: 'Under 40% — constrained by environment',
        deltas: { potentialBoost: 24, intellect: 6, ambition: 14 },
      },
      {
        id: 'opt-steady',
        labelZh: '約 65% — 仲有明顯可複合嘅空間',
        labelEn: 'Around 65% — solid compounding ahead',
        deltas: { potentialBoost: 14, leadership: 6 },
      },
      {
        id: 'opt-peak',
        labelZh: '接近 90% — 已經處於高頻運作狀態',
        labelEn: 'Near 90% — running close to max clock',
        deltas: { valor: 10, leadership: 8, potentialBoost: 4 },
      },
    ],
  },
];

const QUIZ_QUESTIONS_JA: QuizQuestion[] = [
  {
    id: 'q-crisis',
    promptZh: 'ローンチ直前に致命的な P0 障害が発生。最初の一手は？',
    promptEn: 'Critical P0 hits right before launch. First action?',
    options: [
      {
        id: 'opt-lead',
        labelZh: '即座に役割分担し、意思決定層と優先度を同期',
        labelEn: 'Coordinate owners & align execs',
        deltas: { leadership: 22, politics: 10, potentialBoost: 12, ambition: 8 },
      },
      {
        id: 'opt-solo',
        labelZh: '端末を開き、単独でパッチ実装から投入まで完遂',
        labelEn: 'Head down, patch & ship solo',
        deltas: { valor: 26, intellect: 8, potentialBoost: 10, ambition: 4 },
      },
      {
        id: 'opt-root',
        labelZh: '根本原因を切り分け、最小コストの回避設計を提示',
        labelEn: 'Isolate root cause & elegant bypass',
        deltas: { intellect: 26, potentialBoost: 14, ambition: 10 },
      },
      {
        id: 'opt-scope',
        labelZh: '段階リリースへ交渉し、主要 SLA を死守',
        labelEn: 'Renegotiate rollout & protect SLA',
        deltas: { politics: 26, leadership: 6, potentialBoost: 8, ambition: 18 },
      },
    ],
  },
  {
    id: 'q-power',
    promptZh: '競合から報酬 +25%・完全裁量のオファー。本音は？',
    promptEn: 'Rival team offers +25% comp and full autonomy. Real move?',
    options: [
      {
        id: 'opt-stay',
        labelZh: 'ミッションとチームが複利成長するなら残留',
        labelEn: 'Stay if mission & team compound',
        deltas: { leadership: 6, politics: 4, ambition: -18 },
      },
      {
        id: 'opt-counter',
        labelZh: '数値を根拠に現職の権限・報酬条件を再交渉',
        labelEn: 'Leverage it to renegotiate scope/equity',
        deltas: { politics: 14, intellect: 8, ambition: 18 },
      },
      {
        id: 'opt-jump',
        labelZh: '即座に引継ぎ開始。軌道変更は速い方がいい',
        labelEn: 'Accept & switch trajectory fast',
        deltas: { valor: 10, ambition: 34 },
      },
      {
        id: 'opt-startup',
        labelZh: '両方見送り、自分で新規プロダクトを立ち上げ',
        labelEn: 'Skip both & spin up my own venture',
        deltas: { intellect: 12, leadership: 10, potentialBoost: 12, ambition: 40 },
      },
    ],
  },
  {
    id: 'q-leverage',
    promptZh: '出力を10倍にするレバレッジ装置を1つ選ぶなら？',
    promptEn: 'Pick one multiplier to 10x your output.',
    options: [
      {
        id: 'opt-command',
        labelZh: '精鋭チーム接続ネットワーク（連携摩擦ゼロ）',
        labelEn: 'Zero-friction elite squad network',
        deltas: { leadership: 18, politics: 6, potentialBoost: 8 },
      },
      {
        id: 'opt-blade',
        labelZh: '無制限コンピュート＆自動投入パイプライン',
        labelEn: 'Infinite compute & auto-ship pipeline',
        deltas: { valor: 22, potentialBoost: 8 },
      },
      {
        id: 'opt-tome',
        labelZh: '12ヶ月先を読む高精度シミュレーションエンジン',
        labelEn: 'High-fidelity 12-month simulation engine',
        deltas: { intellect: 22, potentialBoost: 10 },
      },
      {
        id: 'opt-seal',
        labelZh: '即時ディストリビューション＆資本アクセス',
        labelEn: 'Instant distribution & capital access',
        deltas: { politics: 22, leadership: 4, potentialBoost: 6 },
      },
    ],
  },
  {
    id: 'q-limit',
    promptZh: '現在、潜在的な最大出力の何割を出せている？',
    promptEn: 'How much of your actual ceiling is deployed today?',
    options: [
      {
        id: 'opt-hidden',
        labelZh: '40%未満 — 環境制約がまだ外れていない',
        labelEn: 'Under 40% — constrained by environment',
        deltas: { potentialBoost: 24, intellect: 6, ambition: 14 },
      },
      {
        id: 'opt-steady',
        labelZh: '65%前後 — まだ十分伸び代あり',
        labelEn: 'Around 65% — solid compounding ahead',
        deltas: { potentialBoost: 14, leadership: 6 },
      },
      {
        id: 'opt-peak',
        labelZh: '90%近く — 高クロック稼働中',
        labelEn: 'Near 90% — running close to max clock',
        deltas: { valor: 10, leadership: 8, potentialBoost: 4 },
      },
    ],
  },
];

export const QUIZ_QUESTIONS = QUIZ_QUESTIONS_ZH;

export function getQuizQuestions(locale: Locale): QuizQuestion[] {
  return locale === 'ja' ? QUIZ_QUESTIONS_JA : QUIZ_QUESTIONS_ZH;
}

export function evaluateQuizProfile(
  name: string,
  answerIds: Record<string, string>,
  locale: Locale = 'zh',
): AppraisalProfile {
  const base: Record<StatKey, number> = {
    leadership: 38,
    valor: 38,
    intellect: 38,
    politics: 38,
  };
  let potentialBoost = 16;
  let ambition = 42;

  getQuizQuestions(locale).forEach((q) => {
    const selected = q.options.find((opt) => opt.id === answerIds[q.id]);
    if (!selected) return;
    if (selected.deltas.leadership) base.leadership += selected.deltas.leadership;
    if (selected.deltas.valor) base.valor += selected.deltas.valor;
    if (selected.deltas.intellect) base.intellect += selected.deltas.intellect;
    if (selected.deltas.politics) base.politics += selected.deltas.politics;
    if (selected.deltas.potentialBoost) potentialBoost += selected.deltas.potentialBoost;
    if (selected.deltas.ambition) ambition += selected.deltas.ambition;
  });

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: {
      current: clamp(base.leadership, 20, 92),
      max: clamp(base.leadership + potentialBoost * 0.65 + (base.leadership > 60 ? 6 : 0), 30, 99),
    },
    valor: {
      current: clamp(base.valor, 20, 92),
      max: clamp(base.valor + potentialBoost * 0.65 + (base.valor > 60 ? 6 : 0), 30, 99),
    },
    intellect: {
      current: clamp(base.intellect, 20, 92),
      max: clamp(base.intellect + potentialBoost * 0.7 + (base.intellect > 60 ? 6 : 0), 30, 99),
    },
    politics: {
      current: clamp(base.politics, 20, 92),
      max: clamp(base.politics + potentialBoost * 0.65 + (base.politics > 60 ? 6 : 0), 30, 99),
    },
  };

  (['leadership', 'valor', 'intellect', 'politics'] as StatKey[]).forEach((k) => {
    if (stats[k].max < stats[k].current) stats[k].max = stats[k].current;
  });

  const sorted = (Object.entries(stats) as Array<[StatKey, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  );
  const topKey = sorted[0][0];

  const archetypes: Record<
    Locale,
    Record<StatKey, { zh: string; en: string; trait: AppraisalProfile['rareTrait'] }>
  > = {
    zh: {
      leadership: {
        zh: '核心指揮・系統調度',
        en: 'Command Operator',
        trait: {
          nameZh: '協作同步場',
          nameEn: 'Alignment Pulse',
          tier: 'S',
          description: '混亂場面一開口即收斂優先級，令成隊對齊同一目標。',
        },
      },
      valor: {
        zh: '高速交付・執行核心',
        en: 'High-Velocity Builder',
        trait: {
          nameZh: '極速推進引擎',
          nameEn: 'Relentless Shipper',
          tier: 'S',
          description: '少廢話高吞吐，直接穿透阻力把產品 ship 上線。',
        },
      },
      intellect: {
        zh: '策略架構・推演核心',
        en: 'Systems Strategist',
        trait: {
          nameZh: '瓶頸透視模組',
          nameEn: 'Bottleneck Scan',
          tier: 'S',
          description: '快速定位複雜系統嘅關鍵約束，用最少資源撬動最大成果。',
        },
      },
      politics: {
        zh: '資源槓桿・外部接口',
        en: 'Leverage Operator',
        trait: {
          nameZh: '多方協調協定',
          nameEn: 'Coalition Protocol',
          tier: 'S',
          description: '善於對齊商業條件與資本資源，把阻力轉化成推進力。',
        },
      },
    },
    ja: {
      leadership: {
        zh: '指揮統括・編隊オペレーター',
        en: 'Command Operator',
        trait: {
          nameZh: '同期収束フィールド',
          nameEn: 'Alignment Pulse',
          tier: 'S',
          description: '混乱状態でも即座に優先順位を収束させ、全員のベクトルを揃える。',
        },
      },
      valor: {
        zh: '高速実装・実行コア',
        en: 'High-Velocity Builder',
        trait: {
          nameZh: '連続投入エンジン',
          nameEn: 'Relentless Shipper',
          tier: 'S',
          description: '議論より成果。高スループットで確実に本番投入まで押し切る。',
        },
      },
      intellect: {
        zh: '構造設計・戦略推演',
        en: 'Systems Strategist',
        trait: {
          nameZh: 'ボトルネック検知',
          nameEn: 'Bottleneck Scan',
          tier: 'S',
          description: '複雑な制約条件から真の急所を抽出し、最小工数で最大成果を狙う。',
        },
      },
      politics: {
        zh: '資源レバレッジ・外交窓口',
        en: 'Leverage Operator',
        trait: {
          nameZh: '合意形成プロトコル',
          nameEn: 'Coalition Protocol',
          tier: 'S',
          description: 'ステークホルダーの利害を整列し、プロジェクト推進力へ変換。',
        },
      },
    },
  };

  const finalAmbition = clamp(ambition, 15, 98);
  const ambLevel = getAmbitionLevel(finalAmbition);
  const badge = getAmbitionBadge(finalAmbition, locale);
  const text = UI_TEXT[locale];

  return {
    id: makeId('quiz'),
    name: name.trim() || text.quizDefaultName,
    titleZh: archetypes[locale][topKey].zh,
    titleEn: archetypes[locale][topKey].en,
    source: 'quiz',
    sourceLabel: text.sourceLabels.quiz,
    rareTrait: archetypes[locale][topKey].trait,
    stats,
    ambition: {
      score: finalAmbition,
      tagline: pick(HUMOR_TAGLINES[locale][ambLevel]),
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes: buildAptitudes(
      {
        infantry: getRank(stats.valor.max),
        cavalry: getRank(stats.leadership.max),
        archer: getRank(stats.politics.max),
        magic: getRank(stats.intellect.max),
      },
      locale,
    ),
    updatedAt: new Date().toISOString(),
  };
}

function isStatScore(value: unknown): value is { current: number; max: number } {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.current === 'number' && typeof obj.max === 'number';
}

export function parseProfileJson(
  raw: string,
  locale: Locale = 'zh',
): { profile?: AppraisalProfile; error?: string } {
  const text = UI_TEXT[locale];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: text.importJsonErrors.syntax };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: text.importJsonErrors.root };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { error: text.importJsonErrors.name };
  }

  const statsRaw = obj.stats as Record<string, unknown> | undefined;
  if (
    !statsRaw ||
    !isStatScore(statsRaw.leadership) ||
    !isStatScore(statsRaw.valor) ||
    !isStatScore(statsRaw.intellect) ||
    !isStatScore(statsRaw.politics)
  ) {
    return { error: text.importJsonErrors.stats };
  }

  const ambRaw = obj.ambition as Record<string, unknown> | undefined;
  const ambScore = typeof ambRaw?.score === 'number' ? clamp(ambRaw.score, 0, 100) : 50;
  const badge = getAmbitionBadge(ambScore, locale);

  const normalizeStat = (s: { current: number; max: number }) => {
    const current = clamp(s.current, 0, 100);
    const max = clamp(Math.max(current, s.max), 0, 100);
    return { current, max };
  };

  const traitRaw = obj.rareTrait as Record<string, unknown> | undefined;
  const tierVal =
    traitRaw?.tier === 'S' || traitRaw?.tier === 'A' || traitRaw?.tier === 'B'
      ? traitRaw.tier
      : 'A';

  const validRanks = new Set(['S', 'A', 'B', 'C', 'D', 'E']);
  const aptitudesRaw = Array.isArray(obj.aptitudes) ? obj.aptitudes : null;
  const aptitudes: AptitudeItem[] = aptitudesRaw
    ? aptitudesRaw
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, 6)
        .map((item, idx) => ({
          key: typeof item.key === 'string' ? item.key : `apt-${idx}`,
          labelZh: typeof item.labelZh === 'string' ? item.labelZh : text.jsonFallbackApt,
          labelEn: typeof item.labelEn === 'string' ? item.labelEn : 'VEC',
          rank: (typeof item.rank === 'string' && validRanks.has(item.rank)
            ? item.rank
            : 'B') as Rank,
        }))
    : buildAptitudes(
        {
          infantry: getRank(statsRaw.valor.max),
          cavalry: getRank(statsRaw.leadership.max),
          archer: getRank(statsRaw.politics.max),
          magic: getRank(statsRaw.intellect.max),
        },
        locale,
      );

  const profile: AppraisalProfile = {
    id: makeId('json'),
    name: obj.name.trim(),
    titleZh: typeof obj.titleZh === 'string' ? obj.titleZh : text.jsonFallbackTitle,
    titleEn: typeof obj.titleEn === 'string' ? obj.titleEn : 'Custom Node',
    source: 'json',
    sourceLabel:
      typeof obj.sourceLabel === 'string' && obj.sourceLabel.trim()
        ? obj.sourceLabel
        : text.sourceLabels.json,
    rareTrait: {
      nameZh: typeof traitRaw?.nameZh === 'string' ? traitRaw.nameZh : text.jsonFallbackTrait,
      nameEn: typeof traitRaw?.nameEn === 'string' ? traitRaw.nameEn : 'Custom Signal',
      tier: tierVal,
      description:
        typeof traitRaw?.description === 'string'
          ? traitRaw.description
          : text.jsonFallbackTraitDesc,
    },
    stats: {
      leadership: normalizeStat(statsRaw.leadership),
      valor: normalizeStat(statsRaw.valor),
      intellect: normalizeStat(statsRaw.intellect),
      politics: normalizeStat(statsRaw.politics),
    },
    ambition: {
      score: ambScore,
      tagline:
        typeof ambRaw?.tagline === 'string' && ambRaw.tagline.trim()
          ? ambRaw.tagline
          : pick(HUMOR_TAGLINES[locale][getAmbitionLevel(ambScore)]),
      badgeLabelZh: typeof ambRaw?.badgeLabelZh === 'string' ? ambRaw.badgeLabelZh : badge.zh,
      badgeLabelEn: typeof ambRaw?.badgeLabelEn === 'string' ? ambRaw.badgeLabelEn : badge.en,
    },
    aptitudes,
    updatedAt: new Date().toISOString(),
  };

  return { profile };
}
