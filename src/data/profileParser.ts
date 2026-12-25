import { UI_TEXT, type Locale } from '../i18n/locale';
import { buildSkillGapPlan } from './careerTools';
import { getAmbitionBadge, getAmbitionLevel, getRank } from './providers';
import type { AppraisalProfile, AptitudeItem, Rank, StatKey } from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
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

interface SignalRule {
  pattern: RegExp;
  label: string;
  weight: number;
}

const LEADERSHIP_RULES: SignalRule[] = [
  { pattern: /\b(lead|leader|leadership|led|manage|manager|managing|director|head of|vp|cto|ceo|founder|co-founder|mentor|coaching|scrum|agile)\b/i, label: 'Lead/Manage', weight: 6 },
  { pattern: /\b(team of \d+|hiring|recruited|org|roadmap|cross-functional)\b/i, label: 'Team Scale', weight: 7 },
  { pattern: /(帶隊|帶領|主管|經理|總監|創辦|統率|管理|團隊|指導|培訓|指揮|リーダー|マネージャー|マネジメント|統括|部長|課長|採用|育成)/i, label: '統率/管理', weight: 7 },
];

const VALOR_RULES: SignalRule[] = [
  { pattern: /\b(ship|shipped|build|built|launch|launched|deploy|deployed|deliver|delivered|production|scale|high-traffic|on-call|incident|pentest|red team|exploit|hackathon|0 to 1|0-to-1)\b/i, label: 'Execution', weight: 6 },
  { pattern: /\b(react|next\.?js|vue|svelte|typescript|javascript|node|python|go|rust|java|kotlin|swift|docker|kubernetes|k8s|aws|gcp|azure|terraform|ci\/cd)\b/i, label: 'Tech Stack', weight: 5 },
  { pattern: /(開發|實戰|上線|部署|交付|架構|系統|優化|救火|滲透|安全|実装|開発|構築|運用|保守|改善|障害対応|リリース|推進)/i, label: '開發/實戰', weight: 6 },
];

const INTELLECT_RULES: SignalRule[] = [
  { pattern: /\b(architect|architecture|algorithm|strategy|strategic|research|ml|ai|llm|rag|agent|nlp|pytorch|tensorflow|data science|analytics|forecast|modeling|optimization|paper|published|patent|phd|master|m\.sc|mba|pmp|cissp|oscp)\b/i, label: 'Strategy/AI', weight: 7 },
  { pattern: /\b(system design|distributed|benchmark|evaluation|root cause|automation)\b/i, label: 'Systems', weight: 6 },
  { pattern: /(策略|軍師|架構|分析|研究|演算法|人工智慧|機器學習|論文|專利|自動化|設計|データ|分析|設計|戦略|研究|論文|特許|自動化|推論)/i, label: '策略/AI', weight: 7 },
];

const POLITICS_RULES: SignalRule[] = [
  { pattern: /\b(stakeholder|client|customer|enterprise|b2b|sales|partnership|partner|negotiate|negotiation|budget|p&l|revenue|arr|roi|executive|board|c-suite|compliance|governance|iso|soc2|gdpr|presentation|speaking|keynote|community|consulting)\b/i, label: 'Stakeholders', weight: 6 },
  { pattern: /\b(growth|marketing|pr|fundraising|investor|pitch|operations|vendor)\b/i, label: 'Biz/Ops', weight: 5 },
  { pattern: /(談判|客戶|持份者|外交|預算|營收|簡報|顧問|合規|治理|跨部門|商務|合作|顧客|交渉|提案|予算|売上|調整|折衝|営業|コンサル|ガバナンス)/i, label: '交涉/外交', weight: 7 },
];

const AMBITION_RULES: SignalRule[] = [
  { pattern: /\b(founder|co-founder|startup|side project|indie|entrepreneur|building|open to work|seeking|opportunities|0 to 1|0-to-1|own product|solo)\b/i, label: 'High Drive', weight: 14 },
  { pattern: /\b(promoted|award|top \d+%|winner|champion|speaker|author)\b/i, label: 'Peak Track', weight: 8 },
  { pattern: /(創業|副業|個人項目|轉工|跳槽|尋找機會|自主開發|獨立|起業|副業|個人開発|転職|独立|新規事業|立ち上げ)/i, label: 'Founder/DRIFT', weight: 14 },
];

const GROWTH_RULES: SignalRule[] = [
  { pattern: /\b(intern|junior|student|graduate|learning|exploring|bootcamp|aspiring|entry|fresh)\b/i, label: 'Growth Upside', weight: 18 },
  { pattern: /(實習|學生|新手|轉職|學習中|畢業|潛力|見習い|学生|新卒|学習中|ジュニア)/i, label: '成長餘地', weight: 18 },
];

function scoreRules(text: string, rules: SignalRule[]): { points: number; hits: string[] } {
  let points = 0;
  const hits: string[] = [];
  for (const rule of rules) {
    const matches = text.match(new RegExp(rule.pattern.source, 'gi'));
    if (matches && matches.length > 0) {
      // Diminishing returns so keyword stuffing does not explode scores.
      const uniqueCount = Math.min(3, new Set(matches.map((m) => m.toLowerCase())).size);
      points += rule.weight + (uniqueCount - 1) * Math.round(rule.weight * 0.5);
      hits.push(rule.label);
    }
  }
  return { points, hits };
}

function guessNameFromText(text: string, fallback: string): string {
  const firstLine = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 2 && line.length <= 42);
  if (!firstLine) return fallback;
  const cleaned = firstLine
    .replace(/^#+\s*/, '')
    .split(/[|｜·•—–-]/)[0]
    .trim();
  if (cleaned.length >= 2 && cleaned.length <= 24) return cleaned;
  return fallback;
}

function extractYearsBoost(text: string): number {
  const matches = text.match(/(\d{1,2})\s*\+?\s*(years?|yrs?|年)/gi);
  if (!matches) return 0;
  let maxYears = 0;
  for (const m of matches) {
    const n = Number.parseInt(m, 10);
    if (!Number.isNaN(n) && n > maxYears && n <= 40) {
      maxYears = n;
    }
  }
  return Math.min(20, maxYears * 2);
}

function pickAptitudesFromText(text: string, stats: Record<StatKey, { current: number; max: number }>, locale: Locale): AptitudeItem[] {
  const infBonus = /(backend|api|database|sql|postgres|redis|go|rust|java|docker|k8s|linux|infra|server|後端|バックエンド|インフラ)/i.test(text) ? 14 : 0;
  const cavBonus = /(frontend|ui|ux|react|vue|svelte|mobile|ios|android|flutter|swift|kotlin|css|design|前端|フロント|モバイル)/i.test(text) ? 14 : 0;
  const arcBonus = /(data|analytics|security|pentest|ctf|soc|qa|testing|devops|terraform|cloud|aws|gcp|資安|安全|數據|セキュリティ|データ)/i.test(text) ? 14 : 0;
  const magBonus = /(ai|ml|llm|gpt|gemini|claude|agent|rag|pytorch|tensorflow|deep learning|nlp|模型|人工智能|機械学習|生成ai)/i.test(text) ? 18 : 0;

  return buildAptitudes(
    {
      infantry: getRank(clamp(stats.valor.max * 0.8 + infBonus, 30, 99)),
      cavalry: getRank(clamp(stats.leadership.max * 0.78 + cavBonus, 30, 99)),
      archer: getRank(clamp(stats.politics.max * 0.78 + arcBonus, 30, 99)),
      magic: getRank(clamp(stats.intellect.max * 0.78 + magBonus, 30, 99)),
    },
    locale,
  );
}

function pickArchetypeAndTrait(
  topKey: StatKey,
  text: string,
  locale: Locale,
): { titleZh: string; titleEn: string; trait: AppraisalProfile['rareTrait'] } {
  const hasAi = /(ai|ml|llm|rag|agent|pytorch|生成ai)/i.test(text);
  const hasSec = /(security|pentest|red team|cyber|ctf|oscp|資安|セキュリティ)/i.test(text);

  if (locale === 'ja') {
    if (hasAi && topKey === 'intellect') {
      return {
        titleZh: 'AI システム設計者',
        titleEn: 'AI Systems Architect',
        trait: {
          nameZh: '自律ワークフロー統合',
          nameEn: 'Model Orchestrator',
          tier: 'S',
          description: 'AI と自動化パイプラインを高精度な本番基盤へ統合する設計者。',
        },
      };
    }
    if (hasSec) {
      return {
        titleZh: '攻撃面解析・セキュリティ',
        titleEn: 'Security Vanguard',
        trait: {
          nameZh: '脆弱性検知センサー',
          nameEn: 'Zero-Day Sense',
          tier: 'S',
          description: '見えない設計欠陥と侵入口を先回りして特定・封鎖。',
        },
      };
    }
    const map: Record<StatKey, { titleZh: string; titleEn: string; trait: AppraisalProfile['rareTrait'] }> = {
      leadership: {
        titleZh: '現場指揮・オペレーター',
        titleEn: 'Field Commander',
        trait: { nameZh: '組織レバレッジ', nameEn: 'Org Multiplier', tier: 'S', description: '複数メンバーのベクトルを束ねて成果へ変換する指揮力。' },
      },
      valor: {
        titleZh: '高速実装・デプロイ核',
        titleEn: 'Shipping Engine',
        trait: { nameZh: '連続デリバリー', nameEn: 'Fast Execution', tier: 'A', description: '設計から本番投入まで一人で走り切る高スループット。' },
      },
      intellect: {
        titleZh: '構造解析・システム参謀',
        titleEn: 'Strategic Tactician',
        trait: { nameZh: '構造分解オプティクス', nameEn: 'Systems Clarity', tier: 'S', description: '複雑な要件をすっきり分解し最適経路へ導く推演力。' },
      },
      politics: {
        titleZh: '対外折衝・調整インターフェース',
        titleEn: 'Stakeholder Envoy',
        trait: { nameZh: '合意形成プロトコル', nameEn: 'Deal Closer', tier: 'A', description: '部門や顧客の利害を整列させる高効率ネゴシエーション。' },
      },
    };
    return map[topKey];
  }

  if (hasAi && topKey === 'intellect') {
    return {
      titleZh: 'AI 系統架構師',
      titleEn: 'AI Systems Architect',
      trait: {
        nameZh: '模型調度核心',
        nameEn: 'Model Orchestrator',
        tier: 'S',
        description: '擅長將 AI 同自動化流程砌成真正落地嘅高槓桿生產力系統。',
      },
    };
  }
  if (hasSec) {
    return {
      titleZh: '攻擊面分析・資安先鋒',
      titleEn: 'Security Vanguard',
      trait: {
        nameZh: '破綻感知雷達',
        nameEn: 'Zero-Day Sense',
        tier: 'S',
        description: '一眼定位系統架構漏洞與風險邊界，攻防切換流暢。',
      },
    };
  }
  const map: Record<StatKey, { titleZh: string; titleEn: string; trait: AppraisalProfile['rareTrait'] }> = {
    leadership: {
      titleZh: '核心指揮・編隊領袖',
      titleEn: 'Field Commander',
      trait: { nameZh: '組織放大係數', nameEn: 'Org Multiplier', tier: 'S', description: '識得將唔同專長嘅 Operator 擺喺最啱嘅位，發揮倍數產出。' },
    },
    valor: {
      titleZh: '高速實戰・交付核心',
      titleEn: 'Shipping Engine',
      trait: { nameZh: '連續推進引擎', nameEn: 'Fast Execution', tier: 'A', description: '由寫扣到上線一手包辦，低噪音高吞吐量交付。' },
    },
    intellect: {
      titleZh: '架構推演・系統分析',
      titleEn: 'Strategic Tactician',
      trait: { nameZh: '瓶頸洞察模組', nameEn: 'Systems Clarity', tier: 'S', description: '快速拆解複雜系統約束，用最少資源撬動最大成果。' },
    },
    politics: {
      titleZh: '跨界槓桿・談判接口',
      titleEn: 'Stakeholder Envoy',
      trait: { nameZh: '資源整合協定', nameEn: 'Deal Closer', tier: 'A', description: '擅長對齊商業條件同持份者預期，加速落地。' },
    },
  };
  return map[topKey];
}

function buildAmbitionNote(score: number, signalsCount: number, locale: Locale): string {
  const level = getAmbitionLevel(score);
  if (locale === 'ja') {
    if (level === 'critical') return '「経歴書の行間から独立・転職オーラがダダ漏れ。引き留めは今すぐ」';
    if (level === 'high') return '「副業・新規開発への熱量が高い。面白い案件を出さないと旅立つ可能性大」';
    if (level === 'mid') return `「実績ワード ${signalsCount} 件検出。裁量と正当な評価があれば頼もしい主力」`;
    return '「堅実・安定志向。チームの柱として長く活躍するポテンシャル高め」';
  }
  if (level === 'critical') return '「履歷字裡行間滲出強烈自立／轉會氣場，想留住佢要快手」';
  if (level === 'high') return '「熱愛開新坑同高自主度，冇足夠舞台好容易畀對面挖走」';
  if (level === 'mid') return `「偵測到 ${signalsCount} 個能力訊號，畀啱發揮空間同回報就係核心戰力」`;
  return '「作風務實穩重，屬於團隊入面最靠得住嘅中流砥柱」';
}

export function parseTextToProfile(
  rawText: string,
  nameOverride: string,
  locale: Locale,
): { profile?: AppraisalProfile; error?: string } {
  const text = rawText.trim();
  const ui = UI_TEXT[locale];
  if (text.length < 16) {
    return { error: ui.importTextTooShort };
  }

  const lead = scoreRules(text, LEADERSHIP_RULES);
  const valor = scoreRules(text, VALOR_RULES);
  const intel = scoreRules(text, INTELLECT_RULES);
  const pol = scoreRules(text, POLITICS_RULES);
  const amb = scoreRules(text, AMBITION_RULES);
  const growth = scoreRules(text, GROWTH_RULES);
  const yearsBoost = extractYearsBoost(text);
  const wordDepth = Math.min(14, Math.floor(text.length / 180));

  const baseFloor = 38 + Math.min(14, Math.round(yearsBoost * 0.7)) + Math.round(wordDepth * 0.5);
  const potentialGapBase = clamp(24 - Math.round(yearsBoost * 0.5) + growth.points, 8, 36);

  const buildStat = (pts: number, variance: number) => {
    const current = clamp(baseFloor + pts + variance, 28, 92);
    const max = clamp(current + potentialGapBase - Math.round(pts * 0.15) + (pts > 16 ? 6 : 0), current + 4, 99);
    return { current, max };
  };

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: buildStat(lead.points, 0),
    valor: buildStat(valor.points, 2),
    intellect: buildStat(intel.points, 1),
    politics: buildStat(pol.points, -1),
  };

  const sorted = (Object.entries(stats) as Array<[StatKey, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  );
  const topKey = sorted[0][0];
  const ambitionScore = clamp(34 + amb.points + Math.round(lead.points * 0.35) + (yearsBoost >= 8 ? 6 : 0), 20, 96);
  const badge = getAmbitionBadge(ambitionScore, locale);

  const signals = Array.from(
    new Set([...lead.hits, ...valor.hits, ...intel.hits, ...pol.hits, ...amb.hits, ...growth.hits]),
  ).slice(0, 8);

  const meta = pickArchetypeAndTrait(topKey, text, locale);
  const displayName = nameOverride.trim() || guessNameFromText(text, locale === 'ja' ? '経歴プロフィール' : '履歷檔案');

  return {
    profile: {
      id: makeId('text'),
      name: displayName,
      titleZh: meta.titleZh,
      titleEn: meta.titleEn,
      source: 'text',
      sourceLabel: ui.sourceLabels.text,
      signals: signals.length ? signals : [locale === 'ja' ? 'テキスト解析' : '文字解析'],
      rareTrait: meta.trait,
      stats,
      ambition: {
        score: ambitionScore,
        tagline: buildAmbitionNote(ambitionScore, signals.length || 1, locale),
        badgeLabelZh: badge.zh,
        badgeLabelEn: badge.en,
      },
      aptitudes: pickAptitudesFromText(text, stats, locale),
      updatedAt: new Date().toISOString(),
    },
  };
}

interface GitHubUserResponse {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  blog: string | null;
  twitter_username: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

interface GitHubRepoResponse {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  pushed_at: string;
  topics?: string[];
}

function extractGitHubUsername(raw: string): string {
  const cleaned = raw.trim().replace(/^@/, '');
  const urlMatch = cleaned.match(/github\.com\/([^/?#]+)/i);
  if (urlMatch?.[1]) return urlMatch[1];
  return cleaned.split(/[/?#\s]/)[0] ?? '';
}

export async function fetchGitHubProfile(
  rawInput: string,
  locale: Locale,
): Promise<{ profile?: AppraisalProfile; error?: string }> {
  const ui = UI_TEXT[locale];
  const username = extractGitHubUsername(rawInput);
  if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return { error: ui.githubInvalidUser };
  }

  let userRes: Response;
  let reposRes: Response;
  try {
    [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
    ]);
  } catch {
    return { error: ui.githubNetworkErr };
  }

  if (userRes.status === 404) return { error: ui.githubNotFound };
  if (userRes.status === 403 || reposRes.status === 403) return { error: ui.githubRateLimit };
  if (!userRes.ok) return { error: ui.githubNetworkErr };

  const user = (await userRes.json()) as GitHubUserResponse;
  const repos = reposRes.ok ? ((await reposRes.json()) as GitHubRepoResponse[]) : [];
  const ownRepos = repos.filter((r) => !r.fork);

  const totalStars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
  const languages = Array.from(
    new Set(ownRepos.map((r) => r.language).filter((l): l is string => Boolean(l))),
  );
  const recentCutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const activeRecent = ownRepos.filter((r) => new Date(r.pushed_at).getTime() >= recentCutoff).length;

  const corpus = [
    user.bio ?? '',
    user.company ?? '',
    ...ownRepos.map((r) => `${r.name} ${r.description ?? ''} ${(r.topics ?? []).join(' ')} ${r.language ?? ''}`),
  ].join(' ');

  const accountYears = Math.max(
    0.5,
    (Date.now() - new Date(user.created_at).getTime()) / (365.25 * 24 * 60 * 60 * 1000),
  );

  // Transparent log-scaled scoring so normal devs and famous maintainers both read cleanly.
  const leadCur = clamp(32 + Math.log10(user.followers + 1) * 20 + Math.log10(totalForks + 1) * 14 + (user.company ? 6 : 0), 28, 94);
  const valorCur = clamp(34 + Math.log10(user.public_repos + 1) * 22 + Math.min(22, activeRecent * 3.2), 30, 95);
  const intelCur = clamp(36 + Math.min(24, languages.length * 4) + Math.log10(totalStars + 1) * 15 + (/(ai|ml|llm|agent|compiler|security|rust)/i.test(corpus) ? 8 : 0), 32, 95);
  const polCur = clamp(
    30 +
      Math.log10(totalStars + 1) * 16 +
      Math.log10(user.followers + 1) * 12 +
      (user.bio ? 8 : 0) +
      (user.blog ? 8 : 0) +
      (user.twitter_username ? 5 : 0),
    26,
    92,
  );

  const upside = clamp(24 - Math.min(12, Math.round(accountYears * 1.1)) + Math.min(12, activeRecent * 1.5), 6, 30);

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: { current: leadCur, max: clamp(leadCur + upside, leadCur + 3, 99) },
    valor: { current: valorCur, max: clamp(valorCur + upside, valorCur + 3, 99) },
    intellect: { current: intelCur, max: clamp(intelCur + upside, intelCur + 3, 99) },
    politics: { current: polCur, max: clamp(polCur + Math.round(upside * 0.9), polCur + 3, 99) },
  };

  // Side-project ambition rises playfully with recent personal repo count!
  const ambitionScore = clamp(
    36 + Math.min(34, activeRecent * 4.5) + Math.min(16, languages.length * 2) + (totalStars > 20 ? 6 : 0),
    22,
    96,
  );
  const badge = getAmbitionBadge(ambitionScore, locale);

  const langCount = (re: RegExp) =>
    ownRepos.filter((r) => re.test(`${r.language ?? ''} ${r.name} ${r.description ?? ''} ${(r.topics ?? []).join(' ')}`)).length;

  const infPts = langCount(/(go|rust|c\+\+|java|c#|python|dockerfile|shell|backend|api|server|postgres)/i);
  const cavPts = langCount(/(typescript|javascript|swift|kotlin|dart|html|css|vue|svelte|react|ios|android|web)/i);
  const arcPts = langCount(/(sql|hcl|terraform|security|pentest|ctf|devops|ci|jupyter|r\b|data)/i);
  const magPts = langCount(/(ai|ml|llm|agent|rag|gpt|gemini|claude|pytorch|tensorflow|neural|nlp)/i);

  const aptitudes = buildAptitudes(
    {
      infantry: getRank(clamp(48 + infPts * 6, 38, 97)),
      cavalry: getRank(clamp(48 + cavPts * 6, 38, 97)),
      archer: getRank(clamp(46 + arcPts * 7, 36, 97)),
      magic: getRank(clamp(46 + magPts * 8, 36, 98)),
    },
    locale,
  );

  const sorted = (Object.entries(stats) as Array<[StatKey, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  );
  const topKey = sorted[0][0];
  const meta = pickArchetypeAndTrait(topKey, corpus, locale);

  const tagline =
    locale === 'ja'
      ? activeRecent >= 6
        ? `「直近90日で ${activeRecent} 件の個人リポジトリを更新中。絶対サイドプロジェクトで独立狙ってる」`
        : activeRecent >= 3
          ? `「公開 ${user.public_repos} リポジトリ・★${totalStars}。夜な夜な新ツールを量産中」`
          : `「公開 ${user.public_repos} リポジトリ・使用言語 ${languages.length || 1} 種。静かに力を蓄える職人型」`
      : activeRecent >= 6
        ? `「近 90 日狂推 ${activeRecent} 個 repo！肯定暗地裡開緊幾個 side project 準備起飛」`
        : activeRecent >= 3
          ? `「手握 ${user.public_repos} 個公開 repo・★${totalStars}，晚晚靜靜地砌緊新嘢」`
          : `「${user.public_repos} 個公開 repo · ${languages.length || 1} 種語言，屬於低調儲氣實力派」`;

  const signals = [
    `${user.public_repos} repos`,
    `★ ${totalStars}`,
    `${user.followers} followers`,
    ...languages.slice(0, 4),
  ];

  return {
    profile: {
      id: makeId('gh'),
      name: user.name?.trim() || `@${user.login}`,
      titleZh: user.bio ? user.bio.slice(0, 22) + (user.bio.length > 22 ? '…' : '') : meta.titleZh,
      titleEn: `@${user.login}`,
      source: 'github',
      sourceLabel: ui.sourceLabels.github,
      signals,
      rareTrait: {
        ...meta.trait,
        description:
          locale === 'ja'
            ? `GitHub公開データ（${user.public_repos} repos / ★${totalStars} / 言語 ${languages.slice(0, 3).join(', ') || '多数'}）から算出。`
            : `由 GitHub 公開數據（${user.public_repos} repos / ★${totalStars} / ${languages.slice(0, 3).join(', ') || '多語言'}）映射而成。`,
      },
      stats,
      ambition: {
        score: ambitionScore,
        tagline,
        badgeLabelZh: badge.zh,
        badgeLabelEn: badge.en,
      },
      aptitudes,
      updatedAt: new Date().toISOString(),
    },
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'you', 'our',
  'are', 'not', 'but', 'all', 'can', 'has', 'more', 'who', 'into', 'than', 'about', 'other',
  'their', 'been', 'also', 'work', 'team', 'role', 'years', 'year', 'experience', 'strong',
  'using', 'build', 'good', 'able', 'plus', 'must', 'skills', 'skill', 'ability', 'working',
]);

function extractKeyTerms(text: string): string[] {
  const latin = text.toLowerCase().match(/[a-z][a-z0-9.+#/-]{2,20}/g) ?? [];
  const cjk = text.match(/[\u4e00-\u9fff\u3040-\u30ff]{2,8}/g) ?? [];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const raw of [...latin, ...cjk]) {
    const t = raw.replace(/^[./-]+|[./-]+$/g, '');
    if (t.length < 2 || STOP_WORDS.has(t) || seen.has(t)) continue;
    seen.add(t);
    terms.push(t);
    if (terms.length >= 28) break;
  }
  return terms;
}

/**
 * Transparent JD × CV skill overlap rubric (100% local in browser).
 */
export function parseJdMatchProfile(
  jdRaw: string,
  cvRaw: string,
  nameOverride: string,
  locale: Locale,
): { profile?: AppraisalProfile; error?: string } {
  const ui = UI_TEXT[locale];
  const jd = jdRaw.trim();
  const cv = cvRaw.trim();
  if (jd.length < 16 || cv.length < 16) {
    return { error: ui.jdTooShort };
  }

  const jdTerms = extractKeyTerms(jd);
  const cvLower = cv.toLowerCase();
  const matched = jdTerms.filter((t) => cvLower.includes(t));
  const missing = jdTerms.filter((t) => !cvLower.includes(t));
  const ratio = jdTerms.length ? matched.length / jdTerms.length : 0.5;

  const baseProfile = parseTextToProfile(cv, nameOverride, locale).profile;
  if (!baseProfile) return { error: ui.jdTooShort };

  const fitScore = clamp(32 + ratio * 62, 28, 96);
  const maxFit = clamp(fitScore + Math.min(26, missing.length * 3 + 8), fitScore + 6, 99);

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: {
      current: clamp(baseProfile.stats.leadership.current * 0.65 + fitScore * 0.35, 28, 95),
      max: clamp(Math.max(baseProfile.stats.leadership.max, maxFit - 2), 40, 99),
    },
    valor: {
      current: clamp(fitScore, 28, 95),
      max: clamp(maxFit, 42, 99),
    },
    intellect: {
      current: clamp(baseProfile.stats.intellect.current * 0.6 + fitScore * 0.4, 28, 95),
      max: clamp(Math.max(baseProfile.stats.intellect.max, maxFit), 42, 99),
    },
    politics: {
      current: clamp(baseProfile.stats.politics.current * 0.7 + fitScore * 0.3, 28, 95),
      max: clamp(Math.max(baseProfile.stats.politics.max, maxFit - 4), 40, 99),
    },
  };

  const ambitionScore = clamp(baseProfile.ambition.score + 10, 35, 96);
  const badge = getAmbitionBadge(ambitionScore, locale);
  const signals = [
    ...matched.slice(0, 4).map((t) => `✓ ${t}`),
    ...missing.slice(0, 3).map((t) => `! ${t}`),
  ];

  const fitPct = Math.round(ratio * 100);
  const desc =
    locale === 'ja'
      ? `JD 一致度 ${fitPct}%（一致 ${matched.length} / 不足 ${missing.length}）。強化候補：${missing.slice(0, 3).join(', ') || 'なし'}`
      : `JD 吻合度 ${fitPct}%（命中 ${matched.length} 項 / 待補 ${missing.length} 項）。建議補強：${missing.slice(0, 3).join(', ') || '幾乎全中'}`;

  return {
    profile: {
      ...baseProfile,
      id: makeId('jd'),
      titleZh: locale === 'ja' ? `職務適合度 ${fitPct}%` : `崗位適性 ${fitPct}%`,
      titleEn: `JD Match ${fitPct}%`,
      source: 'jd',
      sourceLabel: ui.sourceLabels.jd,
      signals,
      actionPlan: buildSkillGapPlan(missing, locale),
      ambition: {
        score: ambitionScore,
        tagline:
          locale === 'ja'
            ? `「転職準備指数 ${ambitionScore}%！不足キーワードを1〜2個足せば即内定圏内」`
            : `「轉職行動指數 ${ambitionScore}%！補返缺嗰 1–2 個關鍵技能就穩入面試圈」`,
        badgeLabelZh: badge.zh,
        badgeLabelEn: badge.en,
      },
      rareTrait: {
        nameZh: locale === 'ja' ? 'キャリア適合解析' : '崗位匹配透視',
        nameEn: 'JD × CV Fit',
        tier: fitPct >= 70 ? 'S' : fitPct >= 45 ? 'A' : 'B',
        description: desc,
      },
      stats,
    },
  };
}
