import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';

const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

let handPromise: Promise<HandLandmarker> | null = null;

/**
 * Lazily initializes MediaPipe HandLandmarker only when the user enables Hand Gesture Control.
 */
export function getHandLandmarker(): Promise<HandLandmarker> {
  if (handPromise) return handPromise;

  handPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_URL__);
    try {
      return await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 1,
      });
    } catch {
      return await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
      });
    }
  })().catch((err) => {
    handPromise = null;
    throw err;
  });

  return handPromise;
}

export type HandGestureType = 'none' | 'pinch' | 'palm';

export interface HandDetectionResult {
  landmarks: NormalizedLandmark[];
  gesture: HandGestureType;
}

function dist2d(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Classifies simple, unmistakable hand gestures:
 * - Pinch: thumb tip (#4) meets index tip (#8)
 * - Open Palm: all four fingertips (#8, #12, #16, #20) extended above their PIP joints
 */
export function detectHandGesture(
  landmarker: HandLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
): HandDetectionResult | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const result = landmarker.detectForVideo(video, timestampMs);
  const lm = result.landmarks?.[0];
  if (!lm || lm.length < 21) return null;

  const pinchDist = dist2d(lm[4], lm[8]);
  const palmSize = dist2d(lm[0], lm[9]) || 0.2;
  if (pinchDist < palmSize * 0.32) {
    return { landmarks: lm, gesture: 'pinch' };
  }

  const indexOpen = lm[8].y < lm[6].y - 0.02;
  const middleOpen = lm[12].y < lm[10].y - 0.02;
  const ringOpen = lm[16].y < lm[14].y - 0.02;
  const pinkyOpen = lm[20].y < lm[18].y - 0.02;

  if (indexOpen && middleOpen && ringOpen && pinkyOpen) {
    return { landmarks: lm, gesture: 'palm' };
  }

  return { landmarks: lm, gesture: 'none' };
}
