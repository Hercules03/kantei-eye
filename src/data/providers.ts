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
    id: 'preset-quiet-ace',
    name: '隱世神級隊友',
    titleZh: '扮豬食老虎・實戰派',
    titleEn: 'Undercover Ace',
    source: 'preset',
    sourceLabel: 'Preset · 預設',
    rareTrait: {
      nameZh: '熬夜救火光環',
      nameEn: 'Deadline Savior',
      tier: 'S',
      description: '平時唔出聲，Release 前 2 小時一個人救返成隊。',
    },
    stats: {
      leadership: { current: 54, max: 91 },
      valor: { current: 68, max: 95 },
      intellect: { current: 74, max: 97 },
      politics: { current: 42, max: 78 },
    },
    ambition: {
      score: 79,
      tagline: '「下份人工加 15% 即刻過檔，LinkedIn 長期開緊 Open to Work」',
      badgeLabelZh: '高危 · 準備跳槽',
      badgeLabelEn: 'HIGH RISK',
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'B', archer: 'C', magic: 'S' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-meeting-strategist',
    name: '開會軍師・羅賽爾',
    titleZh: '簡報煉金術師',
    titleEn: 'Slide Deck Tactician',
    source: 'preset',
    sourceLabel: 'Preset · 預設',
    rareTrait: {
      nameZh: '十秒總結術',
      nameEn: 'TL;DR Aura',
      tier: 'A',
      description: '一個鐘頭嘅會議，佢最後兩分鐘講三句就收工。',
    },
    stats: {
      leadership: { current: 66, max: 88 },
      valor: { current: 31, max: 52 },
      intellect: { current: 86, max: 98 },
      politics: { current: 79, max: 95 },
    },
    ambition: {
      score: 88,
      tagline: '「表面陪笑，其實暗地裡已經多咗兩個 side project 準備自立門戶」',
      badgeLabelZh: '極危 · 隨時自立',
      badgeLabelEn: 'CRITICAL',
    },
    aptitudes: buildAptitudes({ infantry: 'D', cavalry: 'C', archer: 'A', magic: 'S' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-ars-scout',
    name: '佛系伯爵・亞爾斯',
    titleZh: '零輸出・頂級伯樂',
    titleEn: 'Talent Collector',
    source: 'preset',
    sourceLabel: 'Preset · 預設',
    rareTrait: {
      nameZh: '鑑定之眼',
      nameEn: 'Appraisal Eye',
      tier: 'S',
      description: '自己打架唔算勁，但識得捉晒成班 S 級大神幫手做嘢。',
    },
    stats: {
      leadership: { current: 58, max: 93 },
      valor: { current: 34, max: 49 },
      intellect: { current: 51, max: 77 },
      politics: { current: 62, max: 89 },
    },
    ambition: {
      score: 26,
      tagline: '「冇咩野心，最緊要準時收工食好西同組好隊」',
      badgeLabelZh: '安心 · 忠誠打工仔',
      badgeLabelEn: 'LOYAL',
    },
    aptitudes: buildAptitudes({ infantry: 'C', cavalry: 'B', archer: 'D', magic: 'C' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-chaos-pm',
    name: '突發加料・將軍',
    titleZh: '口頭加功能專家',
    titleEn: 'Scope Creep Warlord',
    source: 'preset',
    sourceLabel: 'Preset · 預設',
    rareTrait: {
      nameZh: '順便改埋啦',
      nameEn: 'Just One Quick Fix',
      tier: 'A',
      description: '每當佢講「順便」，團隊當晚自動延遲兩粒鐘收工。',
    },
    stats: {
      leadership: { current: 71, max: 84 },
      valor: { current: 55, max: 73 },
      intellect: { current: 49, max: 66 },
      politics: { current: 83, max: 94 },
    },
    ambition: {
      score: 92,
      tagline: '「你做完呢個 feature 佢已經幫你報咗老闆做下季 KPI」',
      badgeLabelZh: '極危 · 隨時自立',
      badgeLabelEn: 'CRITICAL',
    },
    aptitudes: buildAptitudes({ infantry: 'B', cavalry: 'S', archer: 'B', magic: 'D' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
  {
    id: 'preset-coffee-knight',
    name: '咖啡聖騎士',
    titleZh: '未飲啡・戰力歸零',
    titleEn: 'Caffeine Paladin',
    source: 'preset',
    sourceLabel: 'Preset · 預設',
    rareTrait: {
      nameZh: '雙倍濃縮覺醒',
      nameEn: 'Double Shot Overdrive',
      tier: 'B',
      description: '朝早十點前智力減半，飲完 Iced Latte 全部能力 +35%。',
    },
    stats: {
      leadership: { current: 48, max: 82 },
      valor: { current: 76, max: 92 },
      intellect: { current: 64, max: 88 },
      politics: { current: 52, max: 79 },
    },
    ambition: {
      score: 54,
      tagline: '「只要公司有靚豆免費咖啡機，暫時唔考慮叛變」',
      badgeLabelZh: '觀望 · 可被加薪收買',
      badgeLabelEn: 'WATCH',
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'A', archer: 'C', magic: 'B' }, 'zh'),
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
];

const PRESET_PROFILES_JA: AppraisalProfile[] = [
  {
    ...PRESET_PROFILES[0],
    name: '隠れ最強の味方',
    titleZh: '能ある鷹・実戦派',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '締切直前・奇跡の火消し',
      nameEn: 'Deadline Savior',
      tier: 'S',
      description: '普段は無口だが、リリース2時間前に一人でチーム全員を救う。',
    },
    ambition: {
      ...PRESET_PROFILES[0].ambition,
      tagline: '「年収+15%なら即転職。転職サイトはずっとスカウト受付中」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.high.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.high.en,
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'B', archer: 'C', magic: 'S' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[1],
    name: '会議の軍師・ロセル',
    titleZh: '資料の錬金術師',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '十秒要約の術',
      nameEn: 'TL;DR Aura',
      tier: 'A',
      description: '1時間の長丁場会議を、最後の2分・三言で綺麗に畳む。',
    },
    ambition: {
      ...PRESET_PROFILES[1].ambition,
      tagline: '「笑顔で頷きつつ、裏では副業を2つ抱えて独立準備中」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.critical.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.critical.en,
    },
    aptitudes: buildAptitudes({ infantry: 'D', cavalry: 'C', archer: 'A', magic: 'S' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[2],
    name: 'ゆる貴族・アルス',
    titleZh: '戦闘低め・神スカウト',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: '鑑定スキル',
      nameEn: 'Appraisal Eye',
      tier: 'S',
      description: '自分の火力は控えめだが、S級人材を全員スカウトする才能の塊。',
    },
    ambition: {
      ...PRESET_PROFILES[2].ambition,
      tagline: '「大きな野心はない。定時で帰って旨い飯を食うのが最優先」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.low.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.low.en,
    },
    aptitudes: buildAptitudes({ infantry: 'C', cavalry: 'B', archer: 'D', magic: 'C' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[3],
    name: '仕様変更の将軍',
    titleZh: '口頭追加の覇者',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: 'ついでに直しといて',
      nameEn: 'Just One Quick Fix',
      tier: 'A',
      description: '「ついでに」の一言が出るたび、チームの退勤が自動で2時間延びる。',
    },
    ambition: {
      ...PRESET_PROFILES[3].ambition,
      tagline: '「君が仕上げた機能、もう役員会議で自分の手柄として報告済み」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.critical.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.critical.en,
    },
    aptitudes: buildAptitudes({ infantry: 'B', cavalry: 'S', archer: 'B', magic: 'D' }, 'ja'),
  },
  {
    ...PRESET_PROFILES[4],
    name: '珈琲の聖騎士',
    titleZh: 'カフェイン切れは戦力外',
    sourceLabel: UI_TEXT.ja.sourceLabels.preset,
    rareTrait: {
      nameZh: 'ダブルショット覚醒',
      nameEn: 'Double Shot Overdrive',
      tier: 'B',
      description: '午前10時前は知力半減。アイスラテ補給で全ステータス+35%。',
    },
    ambition: {
      ...PRESET_PROFILES[4].ambition,
      tagline: '「社内に美味しい無料エスプレッソマシンがある限り謀反はしない」',
      badgeLabelZh: UI_TEXT.ja.ambitionBadges.mid.main,
      badgeLabelEn: UI_TEXT.ja.ambitionBadges.mid.en,
    },
    aptitudes: buildAptitudes({ infantry: 'A', cavalry: 'A', archer: 'C', magic: 'B' }, 'ja'),
  },
];

export function getPresetProfiles(locale: Locale): AppraisalProfile[] {
  return locale === 'ja' ? PRESET_PROFILES_JA : PRESET_PROFILES;
}

/**
 * Localizes chrome labels when switching locale live.
 * Built-in presets swap cleanly to their full localized card; custom profiles preserve user text.
 */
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
    { name: '未知候選人', zh: '隱藏版潛力股', en: 'Unranked Prodigy' },
    { name: '摸魚大師', zh: '效率派低調強者', en: 'Stealth Efficiency Mage' },
    { name: '夜行將領', zh: '凌晨兩點靈感爆發', en: '2AM Breakthrough Knight' },
    { name: '會議倖存者', zh: '無傷通過三場 Sync', en: 'Meeting Survivor' },
    { name: '茶水間外交官', zh: '掌握全公司情報網', en: 'Pantry Intelligence Chief' },
    { name: '幸運新手', zh: '第一次 deploy 就成功', en: 'Blessed Deployer' },
    { name: '無情機器', zh: '日日準時 6:00 消失', en: '6PM Vanishing Ninja' },
  ],
  ja: [
    { name: '謎の新人候補', zh: '覚醒待ちの原石', en: 'Unranked Prodigy' },
    { name: '定時帰りの達人', zh: '省エネ・超効率魔導師', en: 'Stealth Efficiency Mage' },
    { name: '深夜の閃き騎士', zh: '午前2時に神コード降臨', en: '2AM Breakthrough Knight' },
    { name: '会議サバイバー', zh: '3連続定例を無傷で生還', en: 'Meeting Survivor' },
    { name: '給湯室の諜報官', zh: '社内の噂をすべて把握', en: 'Pantry Intelligence Chief' },
    { name: '豪運のルーキー', zh: '初回デプロイ一発成功', en: 'Blessed Deployer' },
    { name: '無慈悲な帰宅勢', zh: '18:00ジャストに気配消去', en: '6PM Vanishing Ninja' },
  ],
};

const RANDOM_TRAITS: Record<
  Locale,
  Array<{ nameZh: string; nameEn: string; tier: 'S' | 'A' | 'B'; description: string }>
> = {
  zh: [
    { nameZh: '奇蹟改字術', nameEn: 'One-Line Fix', tier: 'S', description: '改一個字就令成個 system 奇蹟復活。' },
    { nameZh: '極限拖延結界', nameEn: 'Panic Burst', tier: 'A', description: '距離 deadline 越近，思考速度越接近光速。' },
    { nameZh: '免費午餐雷達', nameEn: 'Snack Radar', tier: 'B', description: '辦公室有蛋糕出現後 30 秒內必自動現身。' },
    { nameZh: '高壓冷靜面具', nameEn: 'Poker Face', tier: 'A', description: '伺服器著晒火個樣仲好似飲緊下午茶咁淡定。' },
    { nameZh: '傳說級甩鍋盾', nameEn: 'Blame Deflector', tier: 'S', description: '識得用「我以為之前講咗」反彈 80% 傷害。' },
    { nameZh: '無限耐心光環', nameEn: 'Zen Support', tier: 'A', description: '聽到同一條問題第十次都可以溫柔解釋。' },
  ],
  ja: [
    { nameZh: '一行修正の奇跡', nameEn: 'One-Line Fix', tier: 'S', description: 'たった1行直しただけで全システムが息を吹き返す。' },
    { nameZh: 'ギリギリ覚醒の結界', nameEn: 'Panic Burst', tier: 'A', description: '締切が近づくほど思考速度が光速へ近づく。' },
    { nameZh: '差し入れ探知レーダー', nameEn: 'Snack Radar', tier: 'B', description: 'オフィスにお菓子が届いて30秒以内に必ず出現する。' },
    { nameZh: '鉄壁のポーカーフェイス', nameEn: 'Poker Face', tier: 'A', description: '本番障害で炎上しても午後のお茶会のように落ち着く。' },
    { nameZh: '伝説の責任回避シールド', nameEn: 'Blame Deflector', tier: 'S', description: '「共有済みだと思ってました」でダメージ80%反射。' },
    { nameZh: '無限の忍耐オーラ', nameEn: 'Zen Support', tier: 'A', description: '同じ質問を10回聞かれても笑顔で丁寧に答える。' },
  ],
};

const HUMOR_TAGLINES: Record<Locale, Record<AmbitionLevel, string[]>> = {
  zh: {
    low: [
      '「只要有穩定人工同兩日 WFH，誓死效忠家族」',
      '「佢連開 side project 嘅懶覺時間都唔夠用」',
      '「最大野心係今晚早半個鐘返屋企打機」',
    ],
    mid: [
      '「比你多兩個 side project，暫時仲係友軍」',
      '「加 10% 人工或者免費雙份早餐即可穩定軍心」',
      '「表面佛系，其實偷偷記低邊個成日甩鍋」',
    ],
    high: [
      '「下份人工加 15% 即刻過檔，headhunter 每日 DM 中」',
      '「已經開好個人 GitHub 同作品集，隨時準備轉會」',
      '「下次你叫佢幫手頂班，記得拎多啲誠意出嚟」',
    ],
    critical: [
      '「極高風險！聽講佢已經睇緊隔離團隊個主管位」',
      '「隨時自立門戶！你講嘅每個 idea 佢已經抄低咗」',
      '「手機裝咗三個求職 App，仲日日去廁所覆 Recruiter」',
    ],
  },
  ja: {
    low: [
      '「安定給与と週2リモートさえあれば一生忠誠を誓う」',
      '「副業する暇があったら昼寝したいタイプ」',
      '「最大の野心は今夜30分早く帰ってゲームすること」',
    ],
    mid: [
      '「あなたより副業が2つ多いが、今のところ味方」',
      '「昇給10%か無料モーニングで忠誠度が即回復する」',
      '「穏やかそうに見えて、誰が責任転嫁したか全部メモ済み」',
    ],
    high: [
      '「年収+15%で即移籍。エージェントから毎日DMが来ている」',
      '「ポートフォリオ更新完了済み。いつでも移籍できる状態」',
      '「次に急なヘルプを頼む時は、相当の誠意が必要」',
    ],
    critical: [
      '「超危険！隣の部署のリーダー枠をすでに狙っているらしい」',
      '「独立秒読み！会議で出たアイデアはすでに全部メモ済み」',
      '「スマホに転職アプリ3つ完備。昼休みに面談中」',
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
    const current = isSpike ? randInt(48, 76) : randInt(28, 66);
    const gap = isSpike ? randInt(18, 42) : randInt(10, 32);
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
    promptZh: '團隊聽朝要交貨但爆大 bug，你第一時間會做咩？',
    promptEn: 'Big bug hits right before launch. Your first move?',
    options: [
      {
        id: 'opt-lead',
        labelZh: '即刻分工，安撫軍心兼同步老闆',
        labelEn: 'Rally & assign tasks',
        deltas: { leadership: 22, politics: 10, potentialBoost: 12, ambition: 8 },
      },
      {
        id: 'opt-solo',
        labelZh: '戴耳機自己狂衝直接 fix 晒佢',
        labelEn: 'Headphones on, solo carry',
        deltas: { valor: 26, intellect: 8, potentialBoost: 10, ambition: 4 },
      },
      {
        id: 'opt-root',
        labelZh: '搵出根源同最快繞路方案（workaround）',
        labelEn: 'Spot root cause & clever workaround',
        deltas: { intellect: 26, potentialBoost: 14, ambition: 10 },
      },
      {
        id: 'opt-scope',
        labelZh: '同對方談判改下星期先出，保命要緊',
        labelEn: 'Negotiate scope & timeline',
        deltas: { politics: 26, leadership: 6, potentialBoost: 8, ambition: 18 },
      },
    ],
  },
  {
    id: 'q-power',
    promptZh: '如果有獵頭突然開高 25% 人工挖你，你會？',
    promptEn: 'Recruiter offers +25% salary. Honestly?',
    options: [
      {
        id: 'opt-stay',
        labelZh: '睇吓 team 好唔好玩，唔急走',
        labelEn: 'Stay if the team vibes',
        deltas: { leadership: 6, politics: 4, ambition: -18 },
      },
      {
        id: 'opt-counter',
        labelZh: '拎個 offer 返去同老闆傾加人工',
        labelEn: 'Bring counter-offer to boss',
        deltas: { politics: 14, intellect: 8, ambition: 18 },
      },
      {
        id: 'opt-jump',
        labelZh: '下禮拜就遞信，講咁多做咩',
        labelEn: 'Resign next Monday',
        deltas: { valor: 10, ambition: 34 },
      },
      {
        id: 'opt-startup',
        labelZh: '唔轉工，但順手睇吓有冇機會自己開公司',
        labelEn: 'Skip job, plot my own startup',
        deltas: { intellect: 12, leadership: 10, potentialBoost: 12, ambition: 40 },
      },
    ],
  },
  {
    id: 'q-weapon',
    promptZh: '轉生去異世界，你最想要邊種武器/技能？',
    promptEn: 'Pick your reincarnated cheat skill.',
    options: [
      {
        id: 'opt-command',
        labelZh: '指揮旗幟（全隊 buff +20%）',
        labelEn: 'Banner of Command',
        deltas: { leadership: 18, politics: 6, potentialBoost: 8 },
      },
      {
        id: 'opt-blade',
        labelZh: '黑鋼大劍（純粹暴力輸出）',
        labelEn: 'Greatsword of Execution',
        deltas: { valor: 22, potentialBoost: 8 },
      },
      {
        id: 'opt-tome',
        labelZh: '全知筆記（預測對面下一步）',
        labelEn: 'Tome of Foresight',
        deltas: { intellect: 22, potentialBoost: 10 },
      },
      {
        id: 'opt-seal',
        labelZh: '外交印璽（講價／傾 deal 必勝）',
        labelEn: 'Signet of Diplomacy',
        deltas: { politics: 22, leadership: 4, potentialBoost: 6 },
      },
    ],
  },
  {
    id: 'q-limit',
    promptZh: '覺得自己而家發揮咗幾多成實力？',
    promptEn: 'How much of your real power is unlocked?',
    options: [
      {
        id: 'opt-hidden',
        labelZh: '未夠 40%，仲收埋好多大招',
        labelEn: 'Under 40% — still holding back',
        deltas: { potentialBoost: 24, intellect: 6, ambition: 14 },
      },
      {
        id: 'opt-steady',
        labelZh: '大約 65%，仲有好多位進步',
        labelEn: 'Around 65% — solid room to grow',
        deltas: { potentialBoost: 14, leadership: 6 },
      },
      {
        id: 'opt-peak',
        labelZh: '差唔多 90%，已經係完全體',
        labelEn: 'Near 90% — close to peak',
        deltas: { valor: 10, leadership: 8, potentialBoost: 4 },
      },
    ],
  },
];

const QUIZ_QUESTIONS_JA: QuizQuestion[] = [
  {
    id: 'q-crisis',
    promptZh: '納品直前に致命的なバグ発覚！最初の一手は？',
    promptEn: 'Big bug hits right before launch. Your first move?',
    options: [
      {
        id: 'opt-lead',
        labelZh: '即座に役割分担し、上司にも共有して鎮火する',
        labelEn: 'Rally & assign tasks',
        deltas: { leadership: 22, politics: 10, potentialBoost: 12, ambition: 8 },
      },
      {
        id: 'opt-solo',
        labelZh: 'ヘッドホン装着、一人で全力修正に突入',
        labelEn: 'Headphones on, solo carry',
        deltas: { valor: 26, intellect: 8, potentialBoost: 10, ambition: 4 },
      },
      {
        id: 'opt-root',
        labelZh: '根本原因と最短の回避策を瞬時に割り出す',
        labelEn: 'Spot root cause & clever workaround',
        deltas: { intellect: 26, potentialBoost: 14, ambition: 10 },
      },
      {
        id: 'opt-scope',
        labelZh: '来週リリースへ調整交渉してチームを守る',
        labelEn: 'Negotiate scope & timeline',
        deltas: { politics: 26, leadership: 6, potentialBoost: 8, ambition: 18 },
      },
    ],
  },
  {
    id: 'q-power',
    promptZh: 'ヘッドハンターから年収+25%の誘い。本音は？',
    promptEn: 'Recruiter offers +25% salary. Honestly?',
    options: [
      {
        id: 'opt-stay',
        labelZh: '今のチームが楽しいなら急いで動かない',
        labelEn: 'Stay if the team vibes',
        deltas: { leadership: 6, politics: 4, ambition: -18 },
      },
      {
        id: 'opt-counter',
        labelZh: 'オファーを持って上司と昇給交渉に挑む',
        labelEn: 'Bring counter-offer to boss',
        deltas: { politics: 14, intellect: 8, ambition: 18 },
      },
      {
        id: 'opt-jump',
        labelZh: '来週には退職届を提出。話は早い方がいい',
        labelEn: 'Resign next Monday',
        deltas: { valor: 10, ambition: 34 },
      },
      {
        id: 'opt-startup',
        labelZh: '転職は見送り、自分で起業するチャンスを探る',
        labelEn: 'Skip job, plot my own startup',
        deltas: { intellect: 12, leadership: 10, potentialBoost: 12, ambition: 40 },
      },
    ],
  },
  {
    id: 'q-weapon',
    promptZh: '異世界に転生するなら、どのチート装備を選ぶ？',
    promptEn: 'Pick your reincarnated cheat skill.',
    options: [
      {
        id: 'opt-command',
        labelZh: '指揮の軍旗（味方全員バフ+20%）',
        labelEn: 'Banner of Command',
        deltas: { leadership: 18, politics: 6, potentialBoost: 8 },
      },
      {
        id: 'opt-blade',
        labelZh: '黒鋼の大剣（純粋な圧倒的突破力）',
        labelEn: 'Greatsword of Execution',
        deltas: { valor: 22, potentialBoost: 8 },
      },
      {
        id: 'opt-tome',
        labelZh: '全知の書（敵の次の一手を先読み）',
        labelEn: 'Tome of Foresight',
        deltas: { intellect: 22, potentialBoost: 10 },
      },
      {
        id: 'opt-seal',
        labelZh: '外交の印章（価格・条件交渉が必ず有利）',
        labelEn: 'Signet of Diplomacy',
        deltas: { politics: 22, leadership: 4, potentialBoost: 6 },
      },
    ],
  },
  {
    id: 'q-limit',
    promptZh: '今の実力、潜在能力の何割くらい発揮できてる？',
    promptEn: 'How much of your real power is unlocked?',
    options: [
      {
        id: 'opt-hidden',
        labelZh: '40%未満。まだ奥の手をだいぶ隠してる',
        labelEn: 'Under 40% — still holding back',
        deltas: { potentialBoost: 24, intellect: 6, ambition: 14 },
      },
      {
        id: 'opt-steady',
        labelZh: '65%くらい。まだまだ伸び代がある',
        labelEn: 'Around 65% — solid room to grow',
        deltas: { potentialBoost: 14, leadership: 6 },
      },
      {
        id: 'opt-peak',
        labelZh: 'ほぼ90%。すでに完成形に近い',
        labelEn: 'Near 90% — close to peak',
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
        zh: '天賦統帥・領隊型',
        en: 'Born Commander',
        trait: {
          nameZh: '人心凝聚術',
          nameEn: 'Rally Pulse',
          tier: 'S',
          description: '混亂場面一開口就有方向，隊員願意跟住你行。',
        },
      },
      valor: {
        zh: '前線破陣・執行王',
        en: 'Frontline Executor',
        trait: {
          nameZh: '狂暴交付力',
          nameEn: 'Relentless Shipper',
          tier: 'S',
          description: '少廢話多輸出，實打實推進專案唔怕硬仗。',
        },
      },
      intellect: {
        zh: '運籌帷幄・軍師型',
        en: 'Master Strategist',
        trait: {
          nameZh: '破局洞察眼',
          nameEn: 'Weakpoint Scan',
          tier: 'S',
          description: '一眼睇穿問題樽頸，用最少氣力攞到最大成果。',
        },
      },
      politics: {
        zh: '交涉高手・談判家',
        en: 'Grand Negotiator',
        trait: {
          nameZh: '資源整合術',
          nameEn: 'Coalition Craft',
          tier: 'S',
          description: '識得傾條件、借力打力，將難搞持份者變成盟友。',
        },
      },
    },
    ja: {
      leadership: {
        zh: '天性の統帥・隊長型',
        en: 'Born Commander',
        trait: {
          nameZh: '人心掌握のオーラ',
          nameEn: 'Rally Pulse',
          tier: 'S',
          description: '混乱した現場で一言方向性を示すと、全員が自然とついてくる。',
        },
      },
      valor: {
        zh: '最前線・実行の鬼',
        en: 'Frontline Executor',
        trait: {
          nameZh: '圧倒的推進力',
          nameEn: 'Relentless Shipper',
          tier: 'S',
          description: '言い訳より成果。タフな案件ほど燃える突破タイプ。',
        },
      },
      intellect: {
        zh: '策謀の軍師・参謀型',
        en: 'Master Strategist',
        trait: {
          nameZh: '急所看破の眼',
          nameEn: 'Weakpoint Scan',
          tier: 'S',
          description: '課題のボトルネックを一目で見抜き、最小労力で最大成果を奪う。',
        },
      },
      politics: {
        zh: '交渉の達人・調整役',
        en: 'Grand Negotiator',
        trait: {
          nameZh: '利害調停の術',
          nameEn: 'Coalition Craft',
          tier: 'S',
          description: '難しいステークホルダーも巧みに味方へ引き込む外交手腕。',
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
          labelEn: typeof item.labelEn === 'string' ? item.labelEn : 'APT',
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
    titleEn: typeof obj.titleEn === 'string' ? obj.titleEn : 'Custom Profile',
    source: 'json',
    sourceLabel:
      typeof obj.sourceLabel === 'string' && obj.sourceLabel.trim()
        ? obj.sourceLabel
        : text.sourceLabels.json,
    rareTrait: {
      nameZh: typeof traitRaw?.nameZh === 'string' ? traitRaw.nameZh : text.jsonFallbackTrait,
      nameEn: typeof traitRaw?.nameEn === 'string' ? traitRaw.nameEn : 'Custom Trait',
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
