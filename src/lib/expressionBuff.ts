import {
  FaceLandmarker,
  FilesetResolver,
  type Matrix,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { getAmbitionBadge } from '../data/providers';
import type { AppraisalProfile, StatKey } from '../data/types';
import type { Locale } from '../i18n/locale';

const LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise: Promise<FaceLandmarker> | null = null;

/**
 * Lazily loads MediaPipe FaceLandmarker with 478 landmarks, blendshapes, and 4x4 pose matrix.
 * Shared across 3D Wireframe/Pose optics and reactive expression buffs (single inference pass).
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
        outputFacialTransformationMatrixes: true,
      });
    } catch {
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: LANDMARKER_MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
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

export interface HeadPoseTelemetry {
  yaw: number;
  pitch: number;
  roll: number;
  distanceM: number;
}

export interface FaceLandmarkerFrame {
  landmarks: NormalizedLandmark[];
  matrix: Matrix | null;
  pose: HeadPoseTelemetry | null;
  buff: ExpressionBuff | null;
  blendshapes: Map<string, number>;
}

const BUFF_TABLE: Record<ExpressionKey, ExpressionBuff> = {
  smile: {
    key: 'smile',
    labelZh: '高親和訊號',
    labelJa: '協調シグナル',
    summaryZh: 'LEV +12 · CMD +6',
    summaryJa: 'LEV +12 · CMD +6',
    deltas: { politics: 12, leadership: 6, ambition: -8 },
  },
  shock: {
    key: 'shock',
    labelZh: '峰值爆發態',
    labelJa: 'ピーク出力',
    summaryZh: 'VEL +14 · DRIFT +6%',
    summaryJa: 'VEL +14 · DRIFT +6%',
    deltas: { valor: 14, ambition: 6 },
  },
  fierce: {
    key: 'fierce',
    labelZh: '高壓聚焦態',
    labelJa: '高圧フォーカス',
    summaryZh: 'CMD +10 · VEL +8 · DRIFT +14%',
    summaryJa: 'CMD +10 · VEL +8 · DRIFT +14%',
    deltas: { leadership: 10, valor: 8, ambition: 14 },
  },
  plot: {
    key: 'plot',
    labelZh: '推演盤算中',
    labelJa: '推演モード',
    summaryZh: 'STR +10 · DRIFT +15%',
    summaryJa: 'STR +10 · DRIFT +15%',
    deltas: { intellect: 10, ambition: 15 },
  },
  wink: {
    key: 'wink',
    labelZh: '非對稱訊號',
    labelJa: '非対称シグナル',
    summaryZh: 'STR +8 · LEV +8',
    summaryJa: 'STR +8 · LEV +8',
    deltas: { intellect: 8, politics: 8 },
  },
  calm: {
    key: 'calm',
    labelZh: '零噪音穩定',
    labelJa: '低ノイズ安定',
    summaryZh: 'STR +6',
    summaryJa: 'STR +6',
    deltas: { intellect: 6 },
  },
};

function scoreOf(map: Map<string, number>, name: string): number {
  return map.get(name) ?? 0;
}

function radToDeg(rad: number): number {
  return Math.round((rad * 180) / Math.PI);
}

function extractPose(
  matrix: Matrix | null,
  landmarks: NormalizedLandmark[],
  videoWidth: number,
  mirrored: boolean,
): HeadPoseTelemetry | null {
  // Approximate optical distance using canonical ~63mm inter-ocular spacing heuristic.
  const leftEye = landmarks[468] ?? landmarks[33];
  const rightEye = landmarks[473] ?? landmarks[263];
  let distanceM = 0.65;
  if (leftEye && rightEye && videoWidth > 0) {
    const dx = (rightEye.x - leftEye.x) * videoWidth;
    const dy = (rightEye.y - leftEye.y) * videoWidth * 0.75;
    const ipdPx = Math.hypot(dx, dy);
    if (ipdPx > 8) {
      distanceM = Math.max(0.25, Math.min(2.4, (videoWidth * 0.058) / ipdPx));
    }
  }

  if (!matrix?.data || matrix.data.length < 16) {
    return { yaw: 0, pitch: 0, roll: 0, distanceM: Number(distanceM.toFixed(2)) };
  }

  // Column-major 4x4 matrix from MediaPipe Web Tasks
  const m = matrix.data;
  const r00 = m[0];
  const r10 = m[1];
  const r20 = m[2];
  const r21 = m[6];
  const r22 = m[10];

  const sy = Math.hypot(r00, r10);
  const pitch = radToDeg(Math.atan2(-r21, r22));
  const yawRaw = radToDeg(Math.atan2(-r20, sy));
  const rollRaw = radToDeg(Math.atan2(r10, r00));

  return {
    yaw: mirrored ? -yawRaw : yawRaw,
    pitch,
    roll: mirrored ? -rollRaw : rollRaw,
    distanceM: Number(distanceM.toFixed(2)),
  };
}

/**
 * Runs a single FaceLandmarker pass returning 478 3D landmarks, head-pose telemetry,
 * and reactive expression buff (strictly live pose/expression — never innate trait inference).
 */
export function detectFaceLandmarkerFrame(
  landmarker: FaceLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
  mirrored: boolean,
): FaceLandmarkerFrame | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const result = landmarker.detectForVideo(video, timestampMs);
  const landmarks = result.faceLandmarks?.[0];
  if (!landmarks || landmarks.length === 0) return null;

  const matrix = result.facialTransformationMatrixes?.[0] ?? null;
  const pose = extractPose(matrix, landmarks, video.videoWidth, mirrored);

  let buff: ExpressionBuff | null = null;
  const scores = new Map<string, number>();
  const categories = result.faceBlendshapes?.[0]?.categories;
  if (categories && categories.length) {
    for (const cat of categories) scores.set(cat.categoryName, cat.score);
    const smile = (scoreOf(scores, 'mouthSmileLeft') + scoreOf(scores, 'mouthSmileRight')) / 2;
    const jawOpen = scoreOf(scores, 'jawOpen');
    const browDown = (scoreOf(scores, 'browDownLeft') + scoreOf(scores, 'browDownRight')) / 2;
    const browUp = scoreOf(scores, 'browInnerUp');
    const blinkDiff = Math.abs(scoreOf(scores, 'eyeBlinkLeft') - scoreOf(scores, 'eyeBlinkRight'));

    if (blinkDiff >= 0.48 && smile >= 0.16) buff = BUFF_TABLE.wink;
    else if (jawOpen >= 0.36) buff = BUFF_TABLE.shock;
    else if (smile >= 0.38) buff = BUFF_TABLE.smile;
    else if (browDown >= 0.42) buff = BUFF_TABLE.fierce;
    else if (browUp >= 0.46) buff = BUFF_TABLE.plot;
    else buff = BUFF_TABLE.calm;
  }

  return { landmarks, matrix, pose, buff, blendshapes: scores };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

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
