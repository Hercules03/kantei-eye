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
  waveguide = false,
) {
  ctx.save();
  ctx.strokeStyle = waveguide ? 'rgba(92, 255, 157, 0.86)' : 'rgba(186, 244, 255, 0.82)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle RK800 diamond tick points at 0/90/180/270 deg
  const tick = radius + 3;
  ctx.strokeStyle = waveguide ? 'rgba(184, 255, 178, 0.85)' : 'rgba(56, 217, 255, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x - tick, y);
  ctx.lineTo(x - radius + 1.2, y);
  ctx.moveTo(x + radius - 1.2, y);
  ctx.lineTo(x + tick, y);
  ctx.moveTo(x, y - tick);
  ctx.lineTo(x, y - radius + 1.2);
  ctx.moveTo(x, y + radius - 1.2);
  ctx.lineTo(x, y + tick);
  ctx.stroke();

  ctx.fillStyle = waveguide ? '#d8ffe4' : '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPoseGizmo(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  pose: HeadPoseTelemetry,
  waveguide = false,
) {
  const len = 26;
  const yawRad = (pose.yaw * Math.PI) / 180;
  const pitchRad = (pose.pitch * Math.PI) / 180;
  const rollRad = (pose.roll * Math.PI) / 180;

  const project = (vx: number, vy: number, vz: number): [number, number] => {
    const x1 = vx * Math.cos(rollRad) - vy * Math.sin(rollRad);
    const y1 = vx * Math.sin(rollRad) + vy * Math.cos(rollRad);
    const y2 = y1 * Math.cos(pitchRad) - vz * Math.sin(pitchRad);
    const z2 = y1 * Math.sin(pitchRad) + vz * Math.cos(pitchRad);
    const x3 = x1 * Math.cos(yawRad) + z2 * Math.sin(yawRad);
    return [originX + x3 * len, originY - y2 * len];
  };

  const axes: Array<[number, number, number, string]> = waveguide
    ? [
        [1, 0, 0, 'rgba(92, 255, 157, 0.95)'],
        [0, 1, 0, 'rgba(184, 255, 106, 0.9)'],
        [0, 0, 1, 'rgba(218, 255, 224, 0.9)'],
      ]
    : [
        [1, 0, 0, 'rgba(92, 225, 255, 0.9)'],
        [0, 1, 0, 'rgba(246, 201, 103, 0.88)'],
        [0, 0, 1, 'rgba(230, 249, 255, 0.85)'],
      ];

  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'butt';
  for (const [ax, ay, az, color] of axes) {
    const [ex, ey] = project(ax, ay, az);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.6, 0, Math.PI * 2);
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
  waveguide?: boolean;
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
    waveguide = false,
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

  // 1. 3D Face Wireframe & Optics (CyberLife glacial white-cyan)
  if (faceLandmarks && faceLandmarks.length > 0) {
    // Ultra-fine tessellation mesh
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_TESSELATION,
      toScreen,
      waveguide ? 'rgba(92, 255, 157, 0.14)' : 'rgba(186, 240, 255, 0.1)',
      0.5,
    );

    // Subtle crisp face oval contour
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
      toScreen,
      waveguide ? 'rgba(92, 255, 157, 0.56)' : 'rgba(148, 232, 255, 0.36)',
      0.85,
    );

    // Eye contours
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
      toScreen,
      waveguide ? 'rgba(184, 255, 198, 0.72)' : 'rgba(232, 250, 255, 0.62)',
      0.85,
    );
    drawConnectorSet(
      ctx,
      faceLandmarks,
      FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
      toScreen,
      waveguide ? 'rgba(184, 255, 198, 0.72)' : 'rgba(232, 250, 255, 0.62)',
      0.85,
    );

    // Iris precision reticles (#468 left, #473 right) scaled to eye span
    const lIris = faceLandmarks[468];
    const rIris = faceLandmarks[473];
    let irisRadius = 5.5;
    if (lIris && rIris) {
      const [lx, ly] = toScreen(lIris);
      const [rx, ry] = toScreen(rIris);
      const iod = Math.hypot(rx - lx, ry - ly);
      irisRadius = Math.max(4.5, Math.min(8, iod * 0.065));
      drawIrisReticle(ctx, lx, ly, irisRadius, waveguide);
      drawIrisReticle(ctx, rx, ry, irisRadius, waveguide);
    } else {
      if (lIris) {
        const [lx, ly] = toScreen(lIris);
        drawIrisReticle(ctx, lx, ly, irisRadius, waveguide);
      }
      if (rIris) {
        const [rx, ry] = toScreen(rIris);
        drawIrisReticle(ctx, rx, ry, irisRadius, waveguide);
      }
    }

    // 3D Head-Pose XYZ axis gizmo anchored at nose bridge/tip (#1)
    const nose = faceLandmarks[1];
    if (nose && pose) {
      const [nx, ny] = toScreen(nose);
      drawPoseGizmo(ctx, nx, ny, pose, waveguide);

      // High-contrast floating CAD pill pinned safely above the HUD card edge (never over skin)
      const isCompactView = viewportWidth < 740 || viewportWidth <= viewportHeight * 0.9;
      const line1 = `Y ${pose.yaw >= 0 ? '+' : ''}${pose.yaw}°  P ${pose.pitch >= 0 ? '+' : ''}${pose.pitch}°  R ${pose.roll >= 0 ? '+' : ''}${pose.roll}°`;
      const line2 = `DIST ~${pose.distanceM.toFixed(2)}m`;
      const chipW = 138;
      const chipH = 30;
      const maxBottom = clipBottomPx > 0 ? viewportHeight - clipBottomPx - 8 : viewportHeight - 92;

      let chipX = 12;
      let chipY = Math.max(92, maxBottom - chipH);
      if (!isCompactView) {
        const temple = faceLandmarks[mirrored ? 234 : 454] ?? nose;
        const [tx, ty] = toScreen(temple);
        chipX = Math.min(viewportWidth - chipW - 14, Math.max(14, tx + 16));
        chipY = Math.min(maxBottom - chipH, Math.max(82, ty - 14));
      } else {
        // Right-aligned micro readout sitting just above the compact HUD card
        chipX = Math.max(12, viewportWidth - chipW - 12);
        chipY = Math.max(92, maxBottom - chipH);
      }

      ctx.save();
      ctx.fillStyle = waveguide ? 'rgba(0, 8, 2, 0.78)' : 'rgba(2, 10, 24, 0.72)';
      ctx.strokeStyle = waveguide ? 'rgba(92, 255, 157, 0.56)' : 'rgba(92, 225, 255, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(chipX, chipY, chipW, chipH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = waveguide ? '#5cff9d' : 'rgba(92, 225, 255, 0.9)';
      ctx.fillRect(chipX, chipY + 4, 2, chipH - 8);

      ctx.font = '600 10.5px "Rajdhani", ui-monospace, monospace';
      ctx.fillStyle = waveguide ? '#b8ffcf' : 'rgba(218, 247, 255, 0.94)';
      ctx.fillText(line1, chipX + 8, chipY + 12.5);
      ctx.fillStyle = waveguide ? '#b8ff6a' : 'rgba(246, 201, 103, 0.92)';
      ctx.fillText(line2, chipX + 8, chipY + 24.5);
      ctx.restore();
    }
  }

  // 2. Hand-Gesture Skeleton Overlay (Minority Report vibe)
  if (handLandmarks && handLandmarks.length > 0) {
    drawConnectorSet(
      ctx,
      handLandmarks,
      HandLandmarker.HAND_CONNECTIONS,
      toScreen,
      waveguide ? 'rgba(92, 255, 157, 0.85)' : 'rgba(246, 201, 103, 0.72)',
      1.6,
    );

    ctx.fillStyle = waveguide ? '#d8ffe4' : '#fff3d1';
    for (let i = 0; i < handLandmarks.length; i += 1) {
      const [hx, hy] = toScreen(handLandmarks[i]);
      ctx.beginPath();
      ctx.arc(hx, hy, i === 4 || i === 8 ? 4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Palm hold-to-capture charge ring
    if (palmCharge > 0.02 && handLandmarks[9]) {
      const [px, py] = toScreen(handLandmarks[9]);
      ctx.strokeStyle = waveguide ? '#5cff9d' : 'rgba(92, 225, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, palmCharge));
      ctx.stroke();
    }
  }

  ctx.restore();
}
