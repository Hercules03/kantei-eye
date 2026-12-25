export type Rank = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';

export type StatKey = 'leadership' | 'valor' | 'intellect' | 'politics';

export interface StatScore {
  /** Current realized score (0-100). */
  current: number;
  /** Maximum latent potential (0-100, always >= current). */
  max: number;
}

export interface AptitudeItem {
  key: string;
  labelZh: string;
  labelEn: string;
  rank: Rank;
}

export type AmbitionLevel = 'low' | 'mid' | 'high' | 'critical';

export interface AmbitionRisk {
  /** 0-100 score representing drive / churn / rebellion risk. */
  score: number;
  /** Humorous tag shown in fun mode (or role-drive note in future real mode). */
  tagline: string;
  /** Optional subtitle explaining the risk badge. */
  badgeLabelZh: string;
  badgeLabelEn: string;
}

export type ProfileSource =
  | 'preset'
  | 'random'
  | 'quiz'
  | 'json'
  | 'text'
  | 'github'
  | 'jd'
  | 'csv'
  | 'scorecard'
  | 'ai';

/**
 * Clean data boundary between the camera/HUD layer and any appraisal data source.
 * v0.1 uses Preset / Random / Quiz / JSON.
 * v0.4 adds local CV/PDF, JD×CV, GitHub, CSV batch, Scorecard, and optional BYOK AI.
 */
export interface AppraisalProfile {
  id: string;
  name: string;
  titleZh: string;
  titleEn: string;
  source: ProfileSource;
  sourceLabel: string;
  /** Optional transparent breakdown signals (e.g., detected CV/GitHub keywords). */
  signals?: string[];
  /** Optional action plan items (skill-gap roadmap or AI interview questions). */
  actionPlan?: string[];
  /** Optional archetype badge or specialty note. */
  rareTrait: {
    nameZh: string;
    nameEn: string;
    tier: 'S' | 'A' | 'B';
    description: string;
  };
  stats: Record<StatKey, StatScore>;
  ambition: AmbitionRisk;
  aptitudes: AptitudeItem[];
  updatedAt: string;
}

export interface AppraisalProvider {
  id: ProfileSource;
  label: string;
  getProfile: () => AppraisalProfile;
}

export interface QuizQuestion {
  id: string;
  promptZh: string;
  promptEn: string;
  options: Array<{
    id: string;
    labelZh: string;
    labelEn: string;
    /** Deltas applied to base stats when selected. */
    deltas: {
      leadership?: number;
      valor?: number;
      intellect?: number;
      politics?: number;
      potentialBoost?: number;
      ambition?: number;
    };
  }>;
}

export const STAT_META: Array<{
  key: StatKey;
  labelZh: string;
  labelEn: string;
}> = [
  { key: 'leadership', labelZh: '統率', labelEn: 'Leadership' },
  { key: 'valor', labelZh: '武勇', labelEn: 'Valor' },
  { key: 'intellect', labelZh: '知略', labelEn: 'Intellect' },
  { key: 'politics', labelZh: '政治', labelEn: 'Politics' },
];
