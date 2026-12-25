import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';

export interface ScreenBox {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
}

export interface TrackedFace extends ScreenBox {
  /** Ephemeral UI slot ID (no biometric embeddings stored). */
  slotId: number;
}

const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

let detectorPromise: Promise<FaceDetector> | null = null;
let imageDetectorPromise: Promise<FaceDetector> | null = null;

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
    detectorPromise = null;
    throw err;
  });

  return detectorPromise;
}

/**
 * Lazily initializes a stateless IMAGE-mode FaceDetector for uploaded group/portrait photos.
 */
export function getImageFaceDetector(): Promise<FaceDetector> {
  if (imageDetectorPromise) return imageDetectorPromise;

  imageDetectorPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(__MEDIAPIPE_WASM_URL__);
    try {
      return await FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'GPU' },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45,
      });
    } catch {
      return await FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45,
      });
    }
  })().catch((err) => {
    imageDetectorPromise = null;
    throw err;
  });

  return imageDetectorPromise;
}

/**
 * Detects up to 8 faces in a decoded still photo mapped into viewport coordinates.
 */
export async function detectFacesInImage(
  image: HTMLImageElement,
  viewportWidth: number,
  viewportHeight: number,
): Promise<TrackedFace[]> {
  if (!image.naturalWidth || !image.naturalHeight) return [];
  await image.decode().catch(() => {});
  const detector = await getImageFaceDetector();
  const result = detector.detect(image);
  return result.detections
    .filter((d) => Boolean(d.boundingBox))
    .map((d) =>
      mapVideoBoxToViewport(
        d.boundingBox!,
        d.categories[0]?.score ?? 0,
        image.naturalWidth,
        image.naturalHeight,
        viewportWidth,
        viewportHeight,
        false,
      ),
    )
    .sort((a, b) => a.x + a.width / 2 - (b.x + b.width / 2))
    .slice(0, 8)
    .map((box, idx) => ({ ...box, slotId: 100 + idx }));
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
 * Detects up to 4 visible faces and sorts them left-to-right for predictable switching.
 */
export function detectFaces(
  detector: FaceDetector,
  video: HTMLVideoElement,
  timestampMs: number,
  viewportWidth: number,
  viewportHeight: number,
  mirrored: boolean,
): ScreenBox[] {
  if (!video.videoWidth || !video.videoHeight) return [];
  const result = detector.detectForVideo(video, timestampMs);
  if (!result.detections.length) return [];

  return result.detections
    .filter((d) => Boolean(d.boundingBox))
    .map((d) =>
      mapVideoBoxToViewport(
        d.boundingBox!,
        d.categories[0]?.score ?? 0,
        video.videoWidth,
        video.videoHeight,
        viewportWidth,
        viewportHeight,
        mirrored,
      ),
    )
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 4)
    .sort((a, b) => a.x + a.width / 2 - (b.x + b.width / 2));
}

function centerDistance(a: ScreenBox, b: ScreenBox): number {
  const ax = a.x + a.width / 2;
  const ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2;
  const by = b.y + b.height / 2;
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Keeps ephemeral UI slot IDs stable across frames via nearest-centroid matching
 * and EMA smoothing. Stores zero biometric features.
 */
export function reconcileTrackedFaces(
  prev: TrackedFace[],
  incoming: ScreenBox[],
  nextSlotIdRef: { current: number },
  alpha = 0.25,
): TrackedFace[] {
  if (!incoming.length) return [];

  const usedPrev = new Set<number>();
  const matched: TrackedFace[] = [];

  for (const box of incoming) {
    let bestIdx = -1;
    let bestDist = Math.max(120, Math.min(box.width, box.height) * 1.45);

    for (let i = 0; i < prev.length; i += 1) {
      if (usedPrev.has(i)) continue;
      const dist = centerDistance(prev[i], box);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0) {
      usedPrev.add(bestIdx);
      const old = prev[bestIdx];
      matched.push({
        slotId: old.slotId,
        x: old.x + (box.x - old.x) * alpha,
        y: old.y + (box.y - old.y) * alpha,
        width: old.width + (box.width - old.width) * alpha,
        height: old.height + (box.height - old.height) * alpha,
        confidence: old.confidence + (box.confidence - old.confidence) * alpha,
      });
    } else {
      const slotId = nextSlotIdRef.current;
      nextSlotIdRef.current += 1;
      matched.push({ ...box, slotId });
    }
  }

  return matched;
}
