import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';

const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

let handPromise: Promise<HandLandmarker> | null = null;
let currentDelegate: 'GPU' | 'CPU' = 'CPU';

/**
 * Lazily initializes MediaPipe HandLandmarker only when the user enables Hand Gesture Control.
 * Defaults to CPU delegate so it never competes with FaceDetector/FaceLandmarker for scarce
 * WebGL contexts on mobile Safari/Chrome (true smooth parallel face + hand tracking).
 */
export function getHandLandmarker(delegate: 'GPU' | 'CPU' = 'CPU'): Promise<HandLandmarker> {
  if (handPromise && currentDelegate === delegate) return handPromise;

  if (handPromise && currentDelegate !== delegate) {
    handPromise.then((lm) => lm.close()).catch(() => {});
    handPromise = null;
  }

  currentDelegate = delegate;
  handPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_URL__);
    try {
      return await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.4,
      });
    } catch {
      currentDelegate = 'CPU';
      return await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.4,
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
 * Classifies orientation-invariant hand gestures (works upright, tilted, or sideways):
 * - Pinch: thumb tip (#4) meets index tip (#8)
 * - Open Palm: all four fingertips (#8, #12, #16, #20) extended farther from wrist (#0) than PIP joints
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

  const wrist = lm[0];
  const palmSize = dist2d(wrist, lm[9]) || 0.2;
  const pinchDist = dist2d(lm[4], lm[8]);

  // Require other fingers slightly separated from pinch so a closed fist isn't misread as pinch.
  if (pinchDist < palmSize * 0.36) {
    return { landmarks: lm, gesture: 'pinch' };
  }

  const fingerExtended = (tipIdx: number, pipIdx: number) =>
    dist2d(wrist, lm[tipIdx]) > dist2d(wrist, lm[pipIdx]) * 1.12;

  const indexOpen = fingerExtended(8, 6);
  const middleOpen = fingerExtended(12, 10);
  const ringOpen = fingerExtended(16, 14);
  const pinkyOpen = fingerExtended(20, 18);

  if (indexOpen && middleOpen && ringOpen && pinkyOpen) {
    return { landmarks: lm, gesture: 'palm' };
  }

  return { landmarks: lm, gesture: 'none' };
}
