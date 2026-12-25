import {
  FaceLandmarker,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type { HeadPoseTelemetry } from './expressionBuff';

function mapPoint(
  pt: NormalizedLandmark,
  videoWidth: number,
  videoHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  mirrored: boolean,
): [number, number] {
  const scale = Math.max(viewportWidth / videoWidth, viewportHeight / videoHeight);
  const renderedWidth = videoWidth * scale;
  const renderedHeight = videoHeight * scale;
  const offsetX = (viewportWidth - renderedWidth) / 2;
  const offsetY = (viewportHeight - renderedHeight) / 2;

  const rawX = pt.x * videoWidth * scale + offsetX;
  const y = pt.y * videoHeight * scale + offsetY;
  const x = mirrored ? viewportWidth - rawX : rawX;
  return [x, y];
}

function drawConnectorSet(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  connections: Array<{ start: number; end: number }>,
  toScreen: (p: NormalizedLandmark) => [number, number],
  stroke: string,
  lineWidth: number,
) {
  ctx.beginPath();
  for (let i = 0; i < connections.length; i += 1) {
    const conn = connections[i];
    const a = landmarks[conn.start];
    const b = landmarks[conn.end];
    if (!a || !b) continue;
    const [ax, ay] = toScreen(a);
    const [bx, by] = toScreen(b);
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawIrisReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.85)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  const tick = radius + 4;
  ctx.beginPath();
  ctx.moveTo(x - tick, y);
  ctx.lineTo(x - radius + 2, y);
  ctx.moveTo(x + radius - 2, y);
  ctx.lineTo(x + tick, y);
  ctx.moveTo(x, y - tick);
  ctx.lineTo(x, y - radius + 2);
  ctx.moveTo(x, y + radius - 2);
  ctx.lineTo(x, y + tick);
  ctx.stroke();
  ctx.restore();
}

function drawPoseGizmo(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  pose: HeadPoseTelemetry,
) {
  const len = 36;
  const yawRad = (pose.yaw * Math.PI) / 180;
  const pitchRad = (pose.pitch * Math.PI) / 180;
  const rollRad = (pose.roll * Math.PI) / 180;

  const project = (vx: number, vy: number, vz: number): [number, number] => {
    // Rotate Z (roll), X (pitch), Y (yaw)
    const x1 = vx * Math.cos(rollRad) - vy * Math.sin(rollRad);
    const y1 = vx * Math.sin(rollRad) + vy * Math.cos(rollRad);
    const y2 = y1 * Math.cos(pitchRad) - vz * Math.sin(pitchRad);
    const z2 = y1 * Math.sin(pitchRad) + vz * Math.cos(pitchRad);
    const x3 = x1 * Math.cos(yawRad) + z2 * Math.sin(yawRad);
    return [originX + x3 * len, originY - y2 * len];
  };

  const axes: Array<[number, number, number, string]> = [
    [1, 0, 0, '#5ce1ff'],
    [0, 1, 0, '#f6c967'],
    [0, 0, 1, '#e6f9ff'],
  ];

  ctx.save();
  ctx.lineWidth = 1.8;
  for (const [ax, ay, az, color] of axes) {
    const [ex, ey] = project(ax, ay, az);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface MeshRenderPayload {
  faceLandmarks?: NormalizedLandmark[] | null;
  pose?: HeadPoseTelemetry | null;
  handLandmarks?: NormalizedLandmark[] | null;
  palmCharge?: number; // 0..1
  videoWidth: number;
  videoHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  mirrored: boolean;
  clipBottomPx?: number;
}

/**
 * Renders the 478-point SpaceX/Optimus-style 3D facial wireframe, iris tracking crosshairs,
 * XYZ pose gizmo, distance telemetry, and optional hand-gesture skeleton onto a high-DPI canvas.
 */
export function renderSpatialTelemetry(
  ctx: CanvasRenderingContext2D,
  payload: MeshRenderPayload,
) {
  const {
    faceLandmarks,
    pose,
    handLandmarks,
    palmCharge = 0,
    videoWidth,
    videoHeight,
    viewportWidth,
    viewportHeight,
    mirrored,
    clipBottomPx = 0,
  } = payload;

  ctx.clearRect(0, 0, viewportWidth, viewportHeight);
  if (!videoWidth || !videoHeight) return;

  const toScreen = (p: NormalizedLandmark) =>
    mapPoint(p, videoWidth, videoHeight, viewportWidth, viewportHeight, mirrored);

  ctx.save();
  if (clipBottomPx > 0) {
    ctx.beginPath();
    ctx.rect(0, 0, viewportWidth, Math.max(0, viewportHeight - clipBottomPx));
    ctx.clip();
  }

  // 1. 3D Face Wireframe & Optics
  if (faceLandmarks && faceLandmarks.length > 0) {
    // Ultra-fine tessellation mesh
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_TESSELATION,
      toScreen,
      'rgba(92, 225, 255, 0.14)',
      0.7,
    );

    // Subtle crisp face oval contour
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
      toScreen,
      'rgba(92, 225, 255, 0.52)',
      1.1,
    );

    // Eye contours
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
      toScreen,
      'rgba(186, 238, 255, 0.72)',
      1.1,
    );
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
      toScreen,
      'rgba(186, 238, 255, 0.72)',
      1.1,
    );

    // Iris precision reticles (#468 left, #473 right)
    const lIris = faceLandmarks[468];
    const rIris = faceLandmarks[473];
    if (lIris) {
      const [lx, ly] = toScreen(lIris);
      drawIrisReticle(ctx, lx, ly, 7);
    }
    if (rIris) {
      const [rx, ry] = toScreen(rIris);
      drawIrisReticle(ctx, rx, ry, 7);
    }

    // 3D Head-Pose XYZ axis gizmo anchored at nose bridge/tip (#1)
    const nose = faceLandmarks[1];
    if (nose && pose) {
      const [nx, ny] = toScreen(nose);
      drawPoseGizmo(ctx, nx, ny, pose);

      // Compact floating telemetry tag beside temple
      const temple = faceLandmarks[mirrored ? 234 : 454] ?? nose;
      const [tx, ty] = toScreen(temple);
      const labelX = Math.min(viewportWidth - 150, Math.max(12, tx + 14));
      const labelY = Math.max(76, ty - 6);

      ctx.font = '600 10.5px "Rajdhani", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(206, 245, 255, 0.88)';
      ctx.fillText(
        `Y ${pose.yaw >= 0 ? '+' : ''}${pose.yaw}°  P ${pose.pitch >= 0 ? '+' : ''}${pose.pitch}°  R ${pose.roll >= 0 ? '+' : ''}${pose.roll}°`,
        labelX,
        labelY,
      );
      ctx.fillStyle = 'rgba(246, 201, 103, 0.9)';
      ctx.fillText(`DIST ~${pose.distanceM.toFixed(2)}m`, labelX, labelY + 13);
    }
  }

  // 2. Hand-Gesture Skeleton Overlay (Minority Report vibe)
  if (handLandmarks && handLandmarks.length > 0) {
    drawConnectorSet(
      ctx,
      handLandmarks,
      HandLandmarker.HAND_CONNECTIONS,
      toScreen,
      'rgba(246, 201, 103, 0.65)',
      1.6,
    );

    ctx.fillStyle = '#fff3d1';
    for (let i = 0; i < handLandmarks.length; i += 1) {
      const [hx, hy] = toScreen(handLandmarks[i]);
      ctx.beginPath();
      ctx.arc(hx, hy, i === 4 || i === 8 ? 4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Palm hold-to-capture charge ring
    if (palmCharge > 0.02 && handLandmarks[9]) {
      const [px, py] = toScreen(handLandmarks[9]);
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, palmCharge));
      ctx.stroke();
    }
  }

  ctx.restore();
}
