import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { HeadPoseTelemetry } from './expressionBuff';

export type OpticsExprState = 'neutral' | 'smile' | 'focused' | 'speaking' | 'animated';
export type FramingHint = 'centered' | 'shift-left' | 'shift-right' | 'too-close' | 'too-far' | 'low-light';

export interface LiveOpticsSnapshot {
  /** 0-99 real gaze-to-lens alignment computed from eyeLook* blendshapes + head yaw/pitch. */
  gaze: number;
  /** 0-99 real pose stability over recent ~1.8s rolling window (100 - jitter). */
  stability: number;
  /** 0-99 real face-crop luminance & exposure balance score sampled from the video frame. */
  lighting: number;
  /** 0-99 real facial expression dynamics (blendshape activation intensity). */
  expression: number;
  /** Detected optical state label (strictly live facial motion, never personality/trait). */
  exprState: OpticsExprState;
  /** Measured blink count per minute (estimated over elapsed session window). */
  blinksPerMin: number;
  /** Current 3D head orientation + estimated distance in meters. */
  pose: HeadPoseTelemetry;
  /** Real framing / lighting recommendation for video calls or recordings. */
  framing: FramingHint;
  /** Raw mean luminance (0-255) on face crop for transparency. */
  luma: number;
  /** True once rolling window has collected enough samples to be steady. */
  warmed: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function scoreOf(map: Map<string, number>, name: string): number {
  return map.get(name) ?? 0;
}

/**
 * Stateful, zero-randomness optical telemetry tracker driven by MediaPipe FaceLandmarker
 * blendshapes, 4x4 pose matrix, and a tiny 48x48 offscreen luminance sample.
 * Measures only camera-visible optics — NEVER infers innate traits or personality.
 */
export class LiveOpticsTracker {
  private poseHistory: Array<{ t: number; yaw: number; pitch: number; roll: number }> = [];
  private blinkTimestamps: number[] = [];
  private wasBlinking = false;
  private startMs = 0;
  private lastLumaTime = 0;
  private cachedLuma = 128;
  private cachedLighting = 72;
  private sampleCanvas: HTMLCanvasElement | null = null;
  private sampleCtx: CanvasRenderingContext2D | null = null;

  reset(): void {
    this.poseHistory = [];
    this.blinkTimestamps = [];
    this.wasBlinking = false;
    this.startMs = 0;
    this.lastLumaTime = 0;
    this.cachedLuma = 128;
    this.cachedLighting = 72;
  }

  private sampleFaceLighting(
    video: HTMLVideoElement,
    landmarks: NormalizedLandmark[],
    nowMs: number,
  ): void {
    if (nowMs - this.lastLumaTime < 450) return;
    if (!video.videoWidth || !video.videoHeight) return;
    this.lastLumaTime = nowMs;

    if (!this.sampleCanvas) {
      this.sampleCanvas = document.createElement('canvas');
      this.sampleCanvas.width = 40;
      this.sampleCanvas.height = 40;
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (!this.sampleCtx) return;

    // Bounding box of face landmarks in normalized [0..1] video space.
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;
    for (let i = 0; i < landmarks.length; i += 6) {
      const p = landmarks[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const sx = Math.max(0, minX * video.videoWidth);
    const sy = Math.max(0, minY * video.videoHeight);
    const sw = Math.max(16, Math.min(video.videoWidth - sx, (maxX - minX) * video.videoWidth));
    const sh = Math.max(16, Math.min(video.videoHeight - sy, (maxY - minY) * video.videoHeight));

    try {
      this.sampleCtx.drawImage(video, sx, sy, sw, sh, 0, 0, 40, 40);
      const data = this.sampleCtx.getImageData(0, 0, 40, 40).data;
      let sum = 0;
      let sumSq = 0;
      const n = 40 * 40;
      for (let i = 0; i < data.length; i += 4) {
        const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        sum += y;
        sumSq += y * y;
      }
      const mean = sum / n;
      const variance = Math.max(0, sumSq / n - mean * mean);
      const std = Math.sqrt(variance);

      // Optimal face key-light falls around luma 115-165 with moderate contrast (std ~36-62).
      const exposurePenalty = Math.abs(mean - 138) * 0.62;
      const contrastPenalty = std < 24 ? (24 - std) * 1.1 : std > 82 ? (std - 82) * 0.8 : 0;
      this.cachedLuma = Math.round(mean);
      this.cachedLighting = clamp(98 - exposurePenalty - contrastPenalty, 12, 99);
    } catch {
      // Keep last cached luminance if canvas readback fails.
    }
  }

  update(
    video: HTMLVideoElement,
    landmarks: NormalizedLandmark[],
    pose: HeadPoseTelemetry,
    blendshapes: Map<string, number>,
    nowMs: number,
  ): LiveOpticsSnapshot {
    if (!this.startMs) this.startMs = nowMs;

    // 1. Real Gaze-to-Lens Alignment
    const lookInOut =
      (scoreOf(blendshapes, 'eyeLookInLeft') +
        scoreOf(blendshapes, 'eyeLookOutLeft') +
        scoreOf(blendshapes, 'eyeLookInRight') +
        scoreOf(blendshapes, 'eyeLookOutRight')) /
      4;
    const lookUpDown =
      (scoreOf(blendshapes, 'eyeLookUpLeft') +
        scoreOf(blendshapes, 'eyeLookDownLeft') +
        scoreOf(blendshapes, 'eyeLookUpRight') +
        scoreOf(blendshapes, 'eyeLookDownRight')) /
      4;
    const headPenalty = Math.min(55, Math.abs(pose.yaw) * 1.45 + Math.abs(pose.pitch) * 1.3);
    const eyePenalty = Math.min(48, (lookInOut + lookUpDown) * 95);
    const gaze = clamp(99 - headPenalty - eyePenalty, 8, 99);

    // 2. Real Pose Stability (rolling 1.8s mean absolute velocity)
    this.poseHistory.push({ t: nowMs, yaw: pose.yaw, pitch: pose.pitch, roll: pose.roll });
    const cutoff = nowMs - 1800;
    while (this.poseHistory.length > 0 && this.poseHistory[0].t < cutoff) {
      this.poseHistory.shift();
    }
    let avgDrift = 0;
    if (this.poseHistory.length >= 2) {
      for (let i = 1; i < this.poseHistory.length; i += 1) {
        const prev = this.poseHistory[i - 1];
        const curr = this.poseHistory[i];
        avgDrift +=
          Math.abs(curr.yaw - prev.yaw) +
          Math.abs(curr.pitch - prev.pitch) +
          Math.abs(curr.roll - prev.roll) * 0.7;
      }
      avgDrift /= this.poseHistory.length - 1;
    }
    const stability = clamp(99 - avgDrift * 11, 10, 99);

    // 3. Real Lighting / Exposure score
    this.sampleFaceLighting(video, landmarks, nowMs);

    // 4. Real Expression Dynamics & Blink Rate
    const smile = (scoreOf(blendshapes, 'mouthSmileLeft') + scoreOf(blendshapes, 'mouthSmileRight')) / 2;
    const jawOpen = scoreOf(blendshapes, 'jawOpen');
    const browDown = (scoreOf(blendshapes, 'browDownLeft') + scoreOf(blendshapes, 'browDownRight')) / 2;
    const browUp = scoreOf(blendshapes, 'browInnerUp');
    const expression = clamp((smile * 0.95 + jawOpen * 0.85 + browDown * 0.75 + browUp * 0.65) * 85 + 8, 6, 99);

    let exprState: OpticsExprState = 'neutral';
    if (jawOpen >= 0.28) exprState = 'speaking';
    else if (smile >= 0.34) exprState = 'smile';
    else if (browDown >= 0.38) exprState = 'focused';
    else if (browUp >= 0.42 || expression >= 54) exprState = 'animated';

    const blinkAvg = (scoreOf(blendshapes, 'eyeBlinkLeft') + scoreOf(blendshapes, 'eyeBlinkRight')) / 2;
    const isBlinking = blinkAvg >= 0.52;
    if (isBlinking && !this.wasBlinking) {
      this.blinkTimestamps.push(nowMs);
    }
    this.wasBlinking = isBlinking;
    const blinkCutoff = nowMs - 60000;
    while (this.blinkTimestamps.length > 0 && this.blinkTimestamps[0] < blinkCutoff) {
      this.blinkTimestamps.shift();
    }
    const elapsedMin = Math.max(0.25, Math.min(1, (nowMs - this.startMs) / 60000));
    const blinksPerMin = Math.round(this.blinkTimestamps.length / elapsedMin);

    // 5. Real Framing / Lighting hint
    const noseX = landmarks[1]?.x ?? 0.5;
    let framing: FramingHint = 'centered';
    if (this.cachedLuma < 62) framing = 'low-light';
    else if (pose.distanceM < 0.34) framing = 'too-close';
    else if (pose.distanceM > 1.35) framing = 'too-far';
    else if (noseX < 0.34) framing = 'shift-right';
    else if (noseX > 0.66) framing = 'shift-left';

    return {
      gaze,
      stability,
      lighting: this.cachedLighting,
      expression,
      exprState,
      blinksPerMin,
      pose,
      framing,
      luma: this.cachedLuma,
      warmed: this.poseHistory.length >= 4,
    };
  }
}
