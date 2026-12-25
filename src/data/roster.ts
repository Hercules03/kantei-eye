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
    leadership: '統率領隊',
    valor: '武勇執行',
    intellect: '知略軍師',
    politics: '政治外交',
  };
  const labelJa: Record<StatKey, string> = {
    leadership: '統率（リーダー）',
    valor: '武勇（実行力）',
    intellect: '知略（軍師）',
    politics: '政治（外交調整）',
  };

  const callout =
    locale === 'ja'
      ? avgAmbition >= 72
        ? `全員の野心平均 ${avgAmbition}%！謀反・独立リスク高め、待遇改善推奨。`
        : peaks[weakestKey] < 78
          ? `チーム最弱は「${labelJa[weakestKey]}」（最高 ${peaks[weakestKey]}）。補強スカウト推奨！`
          : `バランスの良い陣容（平均野心 ${avgAmbition}%）。即戦力クラス！`
      : avgAmbition >= 72
        ? `全員平均野心 ${avgAmbition}%！小心隨時內訌／成隊齊齊跳槽！`
        : peaks[weakestKey] < 78
          ? `陣容最缺「${labelZh[weakestKey]}」（隊內最高僅 ${peaks[weakestKey]}），快啲再招攬大神！`
          : `四維陣容好齊整（平均野心 ${avgAmbition}%），已經可以開新專案打天下！`;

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
    zh: { leadership: '主君・領隊', valor: '王牌武將', intellect: '天才軍師', politics: '內政外交官' },
    ja: { leadership: '主君・司令官', valor: 'エース武将', intellect: '天才軍師', politics: '外交・参謀' },
  };

  const roleA = roleLabels[locale][topKey(a)];
  const roleB = roleLabels[locale][topKey(b)];

  const higher = a.ambition.score >= b.ambition.score ? a.name : b.name;
  const verdict =
    locale === 'ja'
      ? ambitionDelta >= 35
        ? `野心差 ${ambitionDelta}%！「${higher}」が裏で実権を握る恐れあり。昇給か権限委譲で回避！`
        : a.ambition.score >= 78 && b.ambition.score >= 78
          ? '野心高め同士のダブルエース！組めば最強、喧嘩すれば即独立。'
          : `好相性 ${synergy}%！お互いの弱点を補い合う黄金タッグ。`
      : ambitionDelta >= 35
        ? `野心相差 ${ambitionDelta}%！「${higher}」好可能會暗中奪權／單飛，記得早啲加人工穩住！`
        : a.ambition.score >= 78 && b.ambition.score >= 78
          ? '雙核超高野心！拍檔做野天下無敵，意見唔合隨時分拆兩間公司。'
          : `相性 ${synergy}%！互補度夠高，屬於一拍即合嘅黃金拍檔。`;

  return { synergy, ambitionDelta, roleA, roleB, verdict };
}
