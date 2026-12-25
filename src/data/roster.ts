import type { Locale } from '../i18n/locale';
import type { AppraisalProfile, StatKey } from './types';
import { STAT_META } from './types';

export const ROSTER_STORAGE_KEY = 'kantei-eye-roster';
const MAX_ROSTER = 30;

export function loadRoster(): AppraisalProfile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AppraisalProfile[]).slice(0, MAX_ROSTER) : [];
  } catch {
    return [];
  }
}

export function saveRoster(items: AppraisalProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ROSTER)));
  } catch {
    // Ignore quota / private mode errors cleanly.
  }
}

export function upsertRetainer(list: AppraisalProfile[], profile: AppraisalProfile): AppraisalProfile[] {
  const withoutDup = list.filter((item) => item.id !== profile.id && item.name !== profile.name);
  return [profile, ...withoutDup].slice(0, MAX_ROSTER);
}

export interface TeamCoverageSummary {
  count: number;
  peaks: Record<StatKey, number>;
  avgs: Record<StatKey, number>;
  weakestKey: StatKey;
  avgAmbition: number;
  callout: string;
}

export function analyzeRoster(list: AppraisalProfile[], locale: Locale): TeamCoverageSummary | null {
  if (!list.length) return null;

  const peaks: Record<StatKey, number> = { leadership: 0, valor: 0, intellect: 0, politics: 0 };
  const sums: Record<StatKey, number> = { leadership: 0, valor: 0, intellect: 0, politics: 0 };
  let ambSum = 0;

  for (const item of list) {
    for (const { key } of STAT_META) {
      sums[key] += item.stats[key].max;
      if (item.stats[key].max > peaks[key]) peaks[key] = item.stats[key].max;
    }
    ambSum += item.ambition.score;
  }

  const avgs: Record<StatKey, number> = {
    leadership: Math.round(sums.leadership / list.length),
    valor: Math.round(sums.valor / list.length),
    intellect: Math.round(sums.intellect / list.length),
    politics: Math.round(sums.politics / list.length),
  };

  const weakestKey = (Object.entries(peaks) as Array<[StatKey, number]>).sort((a, b) => a[1] - b[1])[0][0];
  const avgAmbition = Math.round(ambSum / list.length);

  const labelZh: Record<StatKey, string> = {
    leadership: 'CMD 指揮',
    valor: 'VEL 執行',
    intellect: 'STR 推演',
    politics: 'LEV 槓桿',
  };
  const labelJa: Record<StatKey, string> = {
    leadership: 'CMD 指揮',
    valor: 'VEL 実行',
    intellect: 'STR 戦略',
    politics: 'LEV 交渉',
  };

  const callout =
    locale === 'ja'
      ? avgAmbition >= 72
        ? `平均 DRIFT ${avgAmbition}% — スピンアウト／離脱リスク高め。権限設計の見直し推奨。`
        : peaks[weakestKey] < 78
          ? `最小ベクトル「${labelJa[weakestKey]}」（最大 ${peaks[weakestKey]}）。補強推奨。`
          : `四軸バランス良好（平均 DRIFT ${avgAmbition}%）。即投入レベル。`
      : avgAmbition >= 72
        ? `平均 DRIFT ${avgAmbition}% — 團隊脫軌／單飛風險偏高，建議檢視激勵同舞台。`
        : peaks[weakestKey] < 78
          ? `最弱軸「${labelZh[weakestKey]}」（隊內最高僅 ${peaks[weakestKey]}），出現明顯單點缺口。`
          : `四軸編隊平衡（平均 DRIFT ${avgAmbition}%），具備高強度交付條件。`;

  return { count: list.length, peaks, avgs, weakestKey, avgAmbition, callout };
}

export interface DuoReport {
  synergy: number;
  ambitionDelta: number;
  roleA: string;
  roleB: string;
  verdict: string;
}

export function compareDuo(a: AppraisalProfile, b: AppraisalProfile, locale: Locale): DuoReport {
  let maxCover = 0;
  let complementBonus = 0;

  for (const { key } of STAT_META) {
    maxCover += Math.max(a.stats[key].max, b.stats[key].max);
    const diff = Math.abs(a.stats[key].max - b.stats[key].max);
    if (diff >= 12) complementBonus += Math.min(4, diff / 6);
  }

  const synergy = Math.max(35, Math.min(99, Math.round(maxCover / 4 + complementBonus * 0.6)));
  const ambitionDelta = Math.abs(a.ambition.score - b.ambition.score);

  const topKey = (p: AppraisalProfile): StatKey =>
    (Object.entries(p.stats) as Array<[StatKey, { current: number; max: number }]>).sort(
      (x, y) => y[1].max - x[1].max,
    )[0][0];

  const roleLabels: Record<Locale, Record<StatKey, string>> = {
    zh: { leadership: 'CMD 核心指揮', valor: 'VEL 交付引擎', intellect: 'STR 系統架構', politics: 'LEV 資源槓桿' },
    ja: { leadership: 'CMD 指揮官', valor: 'VEL 実行エンジン', intellect: 'STR 設計参謀', politics: 'LEV 成長レバレッジ' },
  };

  const roleA = roleLabels[locale][topKey(a)];
  const roleB = roleLabels[locale][topKey(b)];

  const higher = a.ambition.score >= b.ambition.score ? a.name : b.name;
  const verdict =
    locale === 'ja'
      ? ambitionDelta >= 35
        ? `DRIFT 差 ${ambitionDelta}%。「${higher}」の独立ベクトルが強め。権限と裁量の再設計推奨。`
        : a.ambition.score >= 78 && b.ambition.score >= 78
          ? '高 DRIFT 双核構成。整合すれば指数成長、衝突すれば即フォーク。'
          : `補完シナジー ${synergy}%。盲点を消し合う高効率ペア。`
      : ambitionDelta >= 35
        ? `DRIFT 相差 ${ambitionDelta}%。「${higher}」脫軌／自立動能明顯偏高，記得對齊股權或自主空間。`
        : a.ambition.score >= 78 && b.ambition.score >= 78
          ? '雙核超高 DRIFT！方向一致時爆發力驚人，分歧時隨時分拆做兩間公司。'
          : `互補相性 ${synergy}%！兩者覆蓋範圍錯位互補，係高槓桿搭檔。`;

  return { synergy, ambitionDelta, roleA, roleB, verdict };
}
