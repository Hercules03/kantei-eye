import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { getAmbitionBadge } from '../data/providers';
import type { AppraisalProfile, StatKey } from '../data/types';
import type { Locale } from '../i18n/locale';

const LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

/**
 * Lazily loads MediaPipe FaceLandmarker only when the user opts into Expression Buff Mode.
 */
export function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_URL__);
    try {
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: LANDMARKER_MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      });
    } catch {
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: LANDMARKER_MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      });
    }
  })().catch((err) => {
    landmarkerPromise = null;
    throw err;
  });

  return landmarkerPromise;
}

export type ExpressionKey = 'smile' | 'shock' | 'fierce' | 'plot' | 'wink' | 'calm';

export interface ExpressionBuff {
  key: ExpressionKey;
  labelZh: string;
  labelJa: string;
  summaryZh: string;
  summaryJa: string;
  deltas: Partial<Record<StatKey, number>> & { ambition?: number };
}

const BUFF_TABLE: Record<ExpressionKey, ExpressionBuff> = {
  smile: {
    key: 'smile',
    labelZh: '微笑親和',
    labelJa: '笑顔外交',
    summaryZh: '政治 +12 · 統率 +6',
    summaryJa: '政治 +12 · 統率 +6',
    deltas: { politics: 12, leadership: 6, ambition: -8 },
  },
  shock: {
    key: 'shock',
    labelZh: '戰意爆發',
    labelJa: '闘気開放',
    summaryZh: '武勇 +14 · 野心 +6%',
    summaryJa: '武勇 +14 · 野心 +6%',
    deltas: { valor: 14, ambition: 6 },
  },
  fierce: {
    key: 'fierce',
    labelZh: '霸氣威壓',
    labelJa: '覇気全開',
    summaryZh: '統率 +10 · 武勇 +8 · 野心 +14%',
    summaryJa: '統率 +10 · 武勇 +8 · 野心 +14%',
    deltas: { leadership: 10, valor: 8, ambition: 14 },
  },
  plot: {
    key: 'plot',
    labelZh: '盤算模式',
    labelJa: '策謀発動',
    summaryZh: '知略 +10 · 野心 +15%',
    summaryJa: '知略 +10 · 野心 +15%',
    deltas: { intellect: 10, ambition: 15 },
  },
  wink: {
    key: 'wink',
    labelZh: '秘技彩蛋',
    labelJa: '秘技・ウインク',
    summaryZh: '知略 +8 · 政治 +8',
    summaryJa: '知略 +8 · 政治 +8',
    deltas: { intellect: 8, politics: 8 },
  },
  calm: {
    key: 'calm',
    labelZh: '冷靜軍師',
    labelJa: '鉄壁の無表情',
    summaryZh: '知略 +6',
    summaryJa: '知略 +6',
    deltas: { intellect: 6 },
  },
};

function scoreOf(map: Map<string, number>, name: string): number {
  return map.get(name) ?? 0;
}

/**
 * Classifies live ARKit blendshape coefficients strictly from the current facial pose/expression.
 * Purely reactive AR filter — never infers real traits or identity.
 */
export function detectExpressionBuff(
  landmarker: FaceLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
): ExpressionBuff | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const result = landmarker.detectForVideo(video, timestampMs);
  const categories = result.faceBlendshapes?.[0]?.categories;
  if (!categories || !categories.length) return null;

  const scores = new Map<string, number>();
  for (const cat of categories) {
    scores.set(cat.categoryName, cat.score);
  }

  const smile = (scoreOf(scores, 'mouthSmileLeft') + scoreOf(scores, 'mouthSmileRight')) / 2;
  const jawOpen = scoreOf(scores, 'jawOpen');
  const browDown = (scoreOf(scores, 'browDownLeft') + scoreOf(scores, 'browDownRight')) / 2;
  const browUp = scoreOf(scores, 'browInnerUp');
  const blinkDiff = Math.abs(scoreOf(scores, 'eyeBlinkLeft') - scoreOf(scores, 'eyeBlinkRight'));

  if (blinkDiff >= 0.48 && smile >= 0.16) return BUFF_TABLE.wink;
  if (jawOpen >= 0.36) return BUFF_TABLE.shock;
  if (smile >= 0.38) return BUFF_TABLE.smile;
  if (browDown >= 0.42) return BUFF_TABLE.fierce;
  if (browUp >= 0.46) return BUFF_TABLE.plot;
  return BUFF_TABLE.calm;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Returns a non-destructive derived profile with temporary expression buffs applied.
 */
export function applyExpressionBuff(
  base: AppraisalProfile,
  buff: ExpressionBuff | null,
  locale: Locale,
): AppraisalProfile {
  if (!buff) return base;
  const stats = { ...base.stats };
  (['leadership', 'valor', 'intellect', 'politics'] as StatKey[]).forEach((key) => {
    const delta = buff.deltas[key] ?? 0;
    if (!delta) return;
    const nextCurrent = clamp(base.stats[key].current + delta, 0, 99);
    const nextMax = clamp(Math.max(nextCurrent, base.stats[key].max + Math.round(delta * 0.4)), 0, 99);
    stats[key] = { current: nextCurrent, max: nextMax };
  });

  const nextAmb = clamp(base.ambition.score + (buff.deltas.ambition ?? 0), 5, 99);
  const badge = getAmbitionBadge(nextAmb, locale);
  const buffLabel = locale === 'ja' ? buff.labelJa : buff.labelZh;

  return {
    ...base,
    sourceLabel: `${base.sourceLabel} · ${buffLabel}`,
    stats,
    ambition: {
      ...base.ambition,
      score: nextAmb,
      badgeLabelZh: badge.zh,
      badgeLabelEn: badge.en,
    },
  };
}
