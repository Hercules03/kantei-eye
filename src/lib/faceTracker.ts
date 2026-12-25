import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';

export interface ScreenBox {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
}

const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

let detectorPromise: Promise<FaceDetector> | null = null;

/**
 * Lazily initializes a single MediaPipe FaceDetector instance in VIDEO mode.
 * Tries GPU delegate first and gracefully falls back to CPU if WebGL/GPU init fails.
 */
export function getFaceDetector(): Promise<FaceDetector> {
  if (detectorPromise) return detectorPromise;

  detectorPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_URL__);
    try {
      return await FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.5,
      });
    } catch {
      return await FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.5,
      });
    }
  })().catch((err) => {
    // Allow retry if network failed on first load.
    detectorPromise = null;
    throw err;
  });

  return detectorPromise;
}

/**
 * Converts a MediaPipe pixel boundingBox from raw video coordinates into
 * viewport pixel coordinates, accounting for `object-fit: cover` cropping
 * and optional horizontal mirroring (front selfie camera).
 */
export function mapVideoBoxToViewport(
  box: { originX: number; originY: number; width: number; height: number },
  confidence: number,
  videoWidth: number,
  videoHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  mirrored: boolean,
): ScreenBox {
  const scale = Math.max(viewportWidth / videoWidth, viewportHeight / videoHeight);
  const renderedWidth = videoWidth * scale;
  const renderedHeight = videoHeight * scale;
  const offsetX = (viewportWidth - renderedWidth) / 2;
  const offsetY = (viewportHeight - renderedHeight) / 2;

  const width = box.width * scale;
  const height = box.height * scale;
  const rawX = box.originX * scale + offsetX;
  const y = box.originY * scale + offsetY;
  const x = mirrored ? viewportWidth - (rawX + width) : rawX;

  return { x, y, width, height, confidence };
}

/**
 * Picks the largest detected face (single-person focus without biometric ID embeddings).
 */
export function pickPrimaryFace(
  detector: FaceDetector,
  video: HTMLVideoElement,
  timestampMs: number,
  viewportWidth: number,
  viewportHeight: number,
  mirrored: boolean,
): ScreenBox | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const result = detector.detectForVideo(video, timestampMs);
  if (!result.detections.length) return null;

  let best = result.detections[0];
  let bestArea = (best.boundingBox?.width ?? 0) * (best.boundingBox?.height ?? 0);

  for (let i = 1; i < result.detections.length; i += 1) {
    const candidate = result.detections[i];
    const area = (candidate.boundingBox?.width ?? 0) * (candidate.boundingBox?.height ?? 0);
    if (area > bestArea) {
      best = candidate;
      bestArea = area;
    }
  }

  if (!best.boundingBox) return null;
  return mapVideoBoxToViewport(
    best.boundingBox,
    best.categories[0]?.score ?? 0,
    video.videoWidth,
    video.videoHeight,
    viewportWidth,
    viewportHeight,
    mirrored,
  );
}

/**
 * Smooth exponential moving average so the hologram reticle and panel glide cleanly.
 */
export function smoothBox(current: ScreenBox | null, target: ScreenBox, alpha = 0.24): ScreenBox {
  if (!current) return target;
  return {
    x: current.x + (target.x - current.x) * alpha,
    y: current.y + (target.y - current.y) * alpha,
    width: current.width + (target.width - current.width) * alpha,
    height: current.height + (target.height - current.height) * alpha,
    confidence: current.confidence + (target.confidence - current.confidence) * alpha,
  };
}
