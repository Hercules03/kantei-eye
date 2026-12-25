import { UI_TEXT, type Locale } from '../i18n/locale';
import { getAmbitionBadge, getOverallRank, getRank } from './providers';
import { STAT_META, type AppraisalProfile, type AptitudeItem, type StatKey } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildAptitudesFromStats(
  stats: Record<StatKey, { current: number; max: number }>,
  locale: Locale,
): AptitudeItem[] {
  const labels = UI_TEXT[locale].aptitudeLabels;
  return [
    { key: 'infantry', labelZh: labels.infantry.main, labelEn: labels.infantry.en, rank: getRank(stats.valor.max) },
    { key: 'cavalry', labelZh: labels.cavalry.main, labelEn: labels.cavalry.en, rank: getRank(stats.leadership.max) },
    { key: 'archer', labelZh: labels.archer.main, labelEn: labels.archer.en, rank: getRank(stats.politics.max) },
    { key: 'magic', labelZh: labels.magic.main, labelEn: labels.magic.en, rank: getRank(stats.intellect.max) },
  ];
}

/**
 * Generates concrete upgrade recommendations from missing JD skills.
 */
export function buildSkillGapPlan(missing: string[], locale: Locale): string[] {
  const top = missing.slice(0, 3);
  if (!top.length) {
    return locale === 'ja'
      ? ['主要要件はほぼ網羅！面接では定量的成果（Before/After）を軸に語ろう。']
      : ['核心關鍵技能幾乎全中！面試重點擺喺量化成果（Before / After）同取捨決策。'];
  }
  if (locale === 'ja') {
    return top.map(
      (kw, i) => `${i + 1}. 「${kw}」の実務エピソードを1件整理するか、週末ミニデモを作って実績リンクを追加。`,
    );
  }
  return top.map(
    (kw, i) => `${i + 1}. 為「${kw}」準備一個實際案例，或週末砌個 mini demo 補上作品連結。`,
  );
}

/**
 * Parses simple RFC-style CSV rows into AppraisalProfiles for batch team imports.
 * Supports EN/ZH/JA column headers: name, title, leadership, valor, intellect, politics, ambition.
 */
export function parseTeamCsv(
  rawCsv: string,
  locale: Locale,
): { profiles: AppraisalProfile[]; error?: string } {
  const ui = UI_TEXT[locale];
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { profiles: [], error: ui.csvErrorFormat };
  }

  const splitRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const findCol = (aliases: string[]) =>
    headers.findIndex((h) => aliases.some((a) => h.includes(a)));

  const nameIdx = findCol(['name', '姓名', '名前', 'member']);
  const titleIdx = findCol(['title', 'role', '職稱', '役職']);
  const leadIdx = findCol(['leadership', 'cmd', 'command', '指揮', '統率', 'lead']);
  const valorIdx = findCol(['valor', 'vel', 'velocity', '執行', '実行', '武勇', 'exec']);
  const intelIdx = findCol(['intellect', 'str', 'strategy', '推演', '戦略', '知略', 'intel']);
  const polIdx = findCol(['politics', 'lev', 'leverage', '槓桿', '交渉', '政治', 'pol']);
  const ambIdx = findCol(['ambition', 'drift', '偏離', '野心', 'amb', 'risk']);

  if (nameIdx < 0) {
    return { profiles: [], error: ui.csvErrorFormat };
  }

  const toNum = (val: string | undefined, fallback: number): number => {
    const n = Number.parseFloat((val ?? '').trim());
    if (Number.isNaN(n)) return fallback;
    return clamp(n <= 5 ? n * 18 : n, 15, 99);
  };

  const profiles: AppraisalProfile[] = [];
  for (let i = 1; i < Math.min(lines.length, 31); i += 1) {
    const cols = splitRow(lines[i]);
    const name = cols[nameIdx]?.trim();
    if (!name) continue;

    const makeStat = (colIdx: number, fallback: number) => {
      const cur = toNum(colIdx >= 0 ? cols[colIdx] : undefined, fallback);
      return { current: cur, max: clamp(cur + 12, cur, 99) };
    };

    const stats: Record<StatKey, { current: number; max: number }> = {
      leadership: makeStat(leadIdx, 60),
      valor: makeStat(valorIdx, 60),
      intellect: makeStat(intelIdx, 60),
      politics: makeStat(polIdx, 60),
    };

    const amb = clamp(toNum(ambIdx >= 0 ? cols[ambIdx] : undefined, 50), 10, 98);
    const badge = getAmbitionBadge(amb, locale);

    profiles.push({
      id: makeId('csv'),
      name,
      titleZh: (titleIdx >= 0 && cols[titleIdx]) || (locale === 'ja' ? 'チームメンバー' : '團隊成員'),
      titleEn: 'Team Matrix',
      source: 'csv',
      sourceLabel: ui.sourceLabels.csv,
      stats,
      ambition: {
        score: amb,
        tagline:
          locale === 'ja'
            ? '「CSV チームスキル表から取り込んだメンバーデータ」'
            : '「由團隊 CSV Skill Matrix 批次匯入嘅成員數據」',
        badgeLabelZh: badge.zh,
        badgeLabelEn: badge.en,
      },
      aptitudes: buildAptitudesFromStats(stats, locale),
      rareTrait: {
        nameZh: locale === 'ja' ? '編成ユニット' : '編隊節點',
        nameEn: 'Index Node',
        tier: getOverallRank({
          id: '',
          name,
          titleZh: '',
          titleEn: '',
          source: 'csv',
          sourceLabel: '',
          stats,
          ambition: { score: amb, tagline: '', badgeLabelZh: '', badgeLabelEn: '' },
          aptitudes: [],
          rareTrait: { nameZh: '', nameEn: '', tier: 'B', description: '' },
          updatedAt: '',
        }) === 'S'
          ? 'S'
          : 'A',
        description: locale === 'ja' ? 'INDEX のレーダー図で不足領域と単一障害点を検出できます。' : '可於 INDEX 雷達圖即時檢視四軸缺口與單點依賴風險。',
      },
      updatedAt: new Date().toISOString(),
    });
  }

  if (!profiles.length) return { profiles: [], error: ui.csvErrorFormat };
  return { profiles };
}

export interface ScorecardInput {
  name: string;
  role: string;
  ratings: Record<StatKey, number>; // 1-5
  ambitionRating: number; // 1-5
  notes: string;
}

export function buildScorecardProfile(input: ScorecardInput, locale: Locale): AppraisalProfile {
  const ui = UI_TEXT[locale];
  const mapScore = (r: number) => clamp(20 + r * 14, 30, 92);
  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: { current: mapScore(input.ratings.leadership), max: clamp(mapScore(input.ratings.leadership) + 10, 40, 99) },
    valor: { current: mapScore(input.ratings.valor), max: clamp(mapScore(input.ratings.valor) + 10, 40, 99) },
    intellect: { current: mapScore(input.ratings.intellect), max: clamp(mapScore(input.ratings.intellect) + 10, 40, 99) },
    politics: { current: mapScore(input.ratings.politics), max: clamp(mapScore(input.ratings.politics) + 10, 40, 99) },
  };
  const amb = clamp(input.ambitionRating * 19, 18, 95);
  const badge = getAmbitionBadge(amb, locale);

  return {
    id: makeId('score'),
    name: input.name.trim() || (locale === 'ja' ? '面接候補者' : '面試候選人'),
    titleZh: input.role.trim() || (locale === 'ja' ? '面談評価カード' : '面試快評卡'),
    titleEn: 'Scorecard',
    source: 'scorecard',
    sourceLabel: ui.sourceLabels.scorecard,
    stats,
    ambition: {
      score: amb,
      tagline:
        input.notes.trim() ||
        (locale === 'ja' ? '「面談ルーブリック評価から作成されたスコアカード」' : '「由面試 1–5 分評分表即時生成」'),
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
    aptitudes: buildAptitudesFromStats(stats, locale),
    actionPlan: input.notes.trim() ? [input.notes.trim()] : undefined,
    rareTrait: {
      nameZh: locale === 'ja' ? '面接評価メモ' : '面試評估備註',
      nameEn: 'Interview Eval',
      tier: 'A',
      description: input.notes.trim() || (locale === 'ja' ? 'Notion / Jira / Plane への貼り付けに対応。' : '支援一鍵複製 Markdown 貼入 Notion / Jira / Plane。'),
    },
    updatedAt: new Date().toISOString(),
  };
}

export function buildScorecardMarkdown(profile: AppraisalProfile, notes: string, locale: Locale): string {
  const ui = UI_TEXT[locale];
  const overall = getOverallRank(profile);
  const rows = STAT_META.map(({ key }) => {
    const s = profile.stats[key];
    return `- **${ui.statLabels[key].main} (${ui.statLabels[key].en}):** ${s.current} / ${s.max} (\`${getRank(s.max)}\`)`;
  }).join('\n');

  return [
    `## ${profile.name} — ${profile.titleZh} (Overall \`${overall}\`)`,
    rows,
    `- **${ui.ambitionLabel}:** ${profile.ambition.score}% (${profile.ambition.badgeLabelZh})`,
    notes.trim() ? `\n### Notes\n${notes.trim()}` : '',
    profile.actionPlan?.length ? `\n### Action Plan / Follow-up\n${profile.actionPlan.map((x) => `- ${x}`).join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export interface VCardFields {
  name: string;
  org: string;
  title: string;
  email: string;
  url: string;
  github: string;
}

export const VCARD_STORAGE_KEY = 'kantei-eye-vcard';

export function loadVCardFields(fallbackName: string): VCardFields {
  const empty: VCardFields = {
    name: fallbackName,
    org: '',
    title: '',
    email: '',
    url: '',
    github: '',
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(VCARD_STORAGE_KEY);
    if (!raw) return empty;
    return { ...empty, ...(JSON.parse(raw) as Partial<VCardFields>) };
  } catch {
    return empty;
  }
}

export function saveVCardFields(fields: VCardFields): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VCARD_STORAGE_KEY, JSON.stringify(fields));
  } catch {
    // Ignore storage quota errors.
  }
}

function escapeVCard(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function buildVCardString(fields: VCardFields, profile: AppraisalProfile): string {
  const noteParts = [
    `${profile.titleZh} (Overall ${getOverallRank(profile)})`,
    fields.github ? `GitHub: https://github.com/${fields.github.replace(/^@/, '')}` : '',
  ].filter(Boolean);

  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCard(fields.name.trim() || profile.name)}`,
    `N:${escapeVCard(fields.name.trim() || profile.name)};;;;`,
    fields.org.trim() ? `ORG:${escapeVCard(fields.org.trim())}` : '',
    fields.title.trim() ? `TITLE:${escapeVCard(fields.title.trim())}` : '',
    fields.email.trim() ? `EMAIL:${escapeVCard(fields.email.trim())}` : '',
    fields.url.trim() ? `URL:${escapeVCard(fields.url.trim())}` : '',
    `NOTE:${escapeVCard(noteParts.join(' | '))}`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
}
