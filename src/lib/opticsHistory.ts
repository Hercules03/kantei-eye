import type { LiveOpticsSnapshot } from './liveOptics';

const STORAGE_KEY = 'kantei-eye-optics-history';
const MAX_DAYS = 14;

export interface DailyOpticsEntry {
  date: string; // YYYY-MM-DD
  gaze: number;
  stability: number;
  lighting: number;
  expression: number;
  samples: number;
}

export function loadOpticsHistory(): DailyOpticsEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DailyOpticsEntry =>
          Boolean(item) &&
          typeof (item as DailyOpticsEntry).date === 'string' &&
          typeof (item as DailyOpticsEntry).gaze === 'number' &&
          typeof (item as DailyOpticsEntry).samples === 'number',
      )
      .slice(-MAX_DAYS);
  } catch {
    return [];
  }
}

/**
 * Updates today's running mean with a fresh live optical measurement (100% localStorage).
 */
export function recordOpticsSample(
  history: DailyOpticsEntry[],
  snap: LiveOpticsSnapshot,
): DailyOpticsEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const existingIdx = history.findIndex((d) => d.date === today);
  let next: DailyOpticsEntry[];

  if (existingIdx >= 0) {
    const curr = history[existingIdx];
    const n = curr.samples;
    const total = n + 1;
    const updated: DailyOpticsEntry = {
      date: today,
      gaze: Math.round((curr.gaze * n + snap.gaze) / total),
      stability: Math.round((curr.stability * n + snap.stability) / total),
      lighting: Math.round((curr.lighting * n + snap.lighting) / total),
      expression: Math.round((curr.expression * n + snap.expression) / total),
      samples: Math.min(9999, total),
    };
    next = [...history];
    next[existingIdx] = updated;
  } else {
    next = [
      ...history,
      {
        date: today,
        gaze: snap.gaze,
        stability: snap.stability,
        lighting: snap.lighting,
        expression: snap.expression,
        samples: 1,
      },
    ].slice(-MAX_DAYS);
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors.
  }
  return next;
}
