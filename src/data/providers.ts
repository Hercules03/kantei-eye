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

export function getAmbitionBadge(score: number): { zh: string; en: string } {
  const level = getAmbitionLevel(score);
  if (level === 'critical') return { zh: '極危 · 隨時自立', en: 'CRITICAL' };
  if (level === 'high') return { zh: '高危 · 準備跳槽', en: 'HIGH RISK' };
  if (level === 'mid') return { zh: '觀望 · 可被加薪收買', en: 'WATCH' };
  return { zh: '安心 · 忠誠打工仔', en: 'LOYAL' };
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
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: 'A' },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: 'B' },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: 'C' },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: 'S' },
    ],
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
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: 'D' },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: 'C' },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: 'A' },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: 'S' },
    ],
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
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: 'C' },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: 'B' },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: 'D' },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: 'C' },
    ],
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
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: 'B' },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: 'S' },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: 'B' },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: 'D' },
    ],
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
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: 'A' },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: 'A' },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: 'C' },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: 'B' },
    ],
    updatedAt: '2026-12-25T00:00:00.000Z',
  },
];

const RANDOM_TITLES = [
  { name: '未知候選人', zh: '隱藏版潛力股', en: 'Unranked Prodigy' },
  { name: '摸魚大師', zh: '效率派低調強者', en: 'Stealth Efficiency Mage' },
  { name: '夜行將領', zh: '凌晨兩點靈感爆發', en: '2AM Breakthrough Knight' },
  { name: '會議倖存者', zh: '無傷通過三場 Sync', en: 'Meeting Survivor' },
  { name: '茶水間外交官', zh: '掌握全公司情報網', en: 'Pantry Intelligence Chief' },
  { name: '幸運新手', zh: '第一次 deploy 就成功', en: 'Blessed Deployer' },
  { name: '無情機器', zh: '日日準時 6:00 消失', en: '6PM Vanishing Ninja' },
];

const RANDOM_TRAITS = [
  { nameZh: '奇蹟改字術', nameEn: 'One-Line Fix', tier: 'S' as const, description: '改一個字就令成個 system 奇蹟復活。' },
  { nameZh: '極限拖延結界', nameEn: 'Panic Burst', tier: 'A' as const, description: '距離 deadline 越近，思考速度越接近光速。' },
  { nameZh: '免費午餐雷達', nameEn: 'Snack Radar', tier: 'B' as const, description: '辦公室有蛋糕出現後 30 秒內必自動現身。' },
  { nameZh: '高壓冷靜面具', nameEn: 'Poker Face', tier: 'A' as const, description: '伺服器著晒火個樣仲好似飲緊下午茶咁淡定。' },
  { nameZh: '傳說級甩鍋盾', nameEn: 'Blame Deflector', tier: 'S' as const, description: '識得用「我以為之前講咗」反彈 80% 傷害。' },
  { nameZh: '無限耐心光環', nameEn: 'Zen Support', tier: 'A' as const, description: '聽到同一條問題第十次都可以溫柔解釋。' },
];

const HUMOR_TAGLINES: Record<AmbitionLevel, string[]> = {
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
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function rollRandomProfile(): AppraisalProfile {
  const persona = pick(RANDOM_TITLES);
  const trait = pick(RANDOM_TRAITS);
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
  const badge = getAmbitionBadge(ambitionScore);

  const aptitudes: AptitudeItem[] = [
    { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: getRank(randInt(32, 95)) },
    { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: getRank(randInt(32, 95)) },
    { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: getRank(randInt(32, 95)) },
    { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: getRank(randInt(32, 95)) },
  ];

  return {
    id: makeId('roll'),
    name: persona.name,
    titleZh: persona.zh,
    titleEn: persona.en,
    source: 'random',
    sourceLabel: 'Reroll · 娛樂隨機',
    rareTrait: trait,
    stats,
    ambition: {
      score: ambitionScore,
      tagline: pick(HUMOR_TAGLINES[level]),
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes,
    updatedAt: new Date().toISOString(),
  };
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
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

export function evaluateQuizProfile(
  name: string,
  answerIds: Record<string, string>,
): AppraisalProfile {
  const base: Record<StatKey, number> = {
    leadership: 38,
    valor: 38,
    intellect: 38,
    politics: 38,
  };
  let potentialBoost = 16;
  let ambition = 42;

  QUIZ_QUESTIONS.forEach((q) => {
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

  // Ensure max is always >= current after clamping
  (['leadership', 'valor', 'intellect', 'politics'] as StatKey[]).forEach((k) => {
    if (stats[k].max < stats[k].current) stats[k].max = stats[k].current;
  });

  const sorted = (Object.entries(stats) as Array<[StatKey, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  );
  const topKey = sorted[0][0];

  const archetypes: Record<StatKey, { zh: string; en: string; trait: AppraisalProfile['rareTrait'] }> = {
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
  };

  const finalAmbition = clamp(ambition, 15, 98);
  const ambLevel = getAmbitionLevel(finalAmbition);
  const badge = getAmbitionBadge(finalAmbition);

  return {
    id: makeId('quiz'),
    name: name.trim() || '受鑑定者',
    titleZh: archetypes[topKey].zh,
    titleEn: archetypes[topKey].en,
    source: 'quiz',
    sourceLabel: 'Quiz · 4題速測',
    rareTrait: archetypes[topKey].trait,
    stats,
    ambition: {
      score: finalAmbition,
      tagline: pick(HUMOR_TAGLINES[ambLevel]),
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes: [
      { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: getRank(stats.valor.max) },
      { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: getRank(stats.leadership.max) },
      { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: getRank(stats.politics.max) },
      { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: getRank(stats.intellect.max) },
    ],
    updatedAt: new Date().toISOString(),
  };
}

function isStatScore(value: unknown): value is { current: number; max: number } {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.current === 'number' && typeof obj.max === 'number';
}

export function parseProfileJson(raw: string): { profile?: AppraisalProfile; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'JSON 格式錯誤（請檢查括號或逗號）。Invalid JSON syntax.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: 'JSON 必須係一個 object。Root must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { error: '缺少必填欄位 "name"。Missing required string field: name.' };
  }

  const statsRaw = obj.stats as Record<string, unknown> | undefined;
  if (
    !statsRaw ||
    !isStatScore(statsRaw.leadership) ||
    !isStatScore(statsRaw.valor) ||
    !isStatScore(statsRaw.intellect) ||
    !isStatScore(statsRaw.politics)
  ) {
    return {
      error:
        'stats 必須包含 leadership、valor、intellect、politics，每個都有 { current, max } 數字。',
    };
  }

  const ambRaw = obj.ambition as Record<string, unknown> | undefined;
  const ambScore = typeof ambRaw?.score === 'number' ? clamp(ambRaw.score, 0, 100) : 50;
  const badge = getAmbitionBadge(ambScore);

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
          labelZh: typeof item.labelZh === 'string' ? item.labelZh : '適性',
          labelEn: typeof item.labelEn === 'string' ? item.labelEn : 'APT',
          rank: (typeof item.rank === 'string' && validRanks.has(item.rank)
            ? item.rank
            : 'B') as Rank,
        }))
    : [
        { key: 'infantry', labelZh: '步兵', labelEn: 'INF', rank: getRank(statsRaw.valor.max) },
        { key: 'cavalry', labelZh: '騎兵', labelEn: 'CAV', rank: getRank(statsRaw.leadership.max) },
        { key: 'archer', labelZh: '弓兵', labelEn: 'ARC', rank: getRank(statsRaw.politics.max) },
        { key: 'magic', labelZh: '魔法', labelEn: 'MAG', rank: getRank(statsRaw.intellect.max) },
      ];

  const profile: AppraisalProfile = {
    id: makeId('json'),
    name: obj.name.trim(),
    titleZh: typeof obj.titleZh === 'string' ? obj.titleZh : '自訂檔案',
    titleEn: typeof obj.titleEn === 'string' ? obj.titleEn : 'Custom Profile',
    source: 'json',
    sourceLabel:
      typeof obj.sourceLabel === 'string' && obj.sourceLabel.trim()
        ? obj.sourceLabel
        : 'JSON · 外部資料',
    rareTrait: {
      nameZh: typeof traitRaw?.nameZh === 'string' ? traitRaw.nameZh : '潛力未覺醒',
      nameEn: typeof traitRaw?.nameEn === 'string' ? traitRaw.nameEn : 'Custom Trait',
      tier: tierVal,
      description:
        typeof traitRaw?.description === 'string'
          ? traitRaw.description
          : '由外部 JSON / Team Profile 匯入嘅數值。',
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
          : pick(HUMOR_TAGLINES[getAmbitionLevel(ambScore)]),
      badgeLabelZh:
        typeof ambRaw?.badgeLabelZh === 'string' ? ambRaw.badgeLabelZh : badge.zh,
      badgeLabelEn:
        typeof ambRaw?.badgeLabelEn === 'string' ? ambRaw.badgeLabelEn : badge.en,
    },
    aptitudes,
    updatedAt: new Date().toISOString(),
  };

  return { profile };
}
