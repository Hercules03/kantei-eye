import { computeTrajectory } from '../components/TrajectoryChart';
import { getAmbitionLevel, getOverallRank, getRank } from '../data/providers';
import { STAT_META, type AppraisalProfile, type Rank } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import type { ScreenBox } from './faceTracker';
import type { LiveOpticsSnapshot } from './liveOptics';

const CARD_W = 1080;
const CARD_H = 1350;

function rankColor(rank: Rank): string {
  if (rank === 'S') return '#f6c967';
  if (rank === 'A') return '#5ce1ff';
  if (rank === 'B') return '#7dd3fc';
  if (rank === 'C') return '#cbd5e1';
  return '#94a3b8';
}

function ambitionColor(score: number): string {
  const level = getAmbitionLevel(score);
  if (level === 'critical') return '#ff6b6b';
  if (level === 'high') return '#fb923c';
  if (level === 'mid') return '#fbbf24';
  return '#4ade80';
}

function chamferPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: number) {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

/**
 * Character-safe line wrapper that handles mixed CJK + Latin strings cleanly.
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';

  for (const ch of chars) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }

  const consumed = lines.join('').length + current.length;
  if (consumed < chars.length) {
    let tail = current + chars.slice(consumed).join('');
    while (tail.length > 1 && ctx.measureText(`${tail}…`).width > maxWidth) {
      tail = tail.slice(0, -1);
    }
    lines.push(`${tail}…`);
  } else if (current) {
    lines.push(current);
  }
  return lines;
}

function drawHatchedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (w <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(144, 224, 239, 0.48)';
  ctx.lineWidth = 4;
  for (let i = -h; i < w + h; i += 14) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h * 0.72, y);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp upper-bound cap
  ctx.fillStyle = 'rgba(186, 238, 255, 0.92)';
  ctx.fillRect(x + w - 2.5, y, 2.5, h);
}

function drawReticleOnExport(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
) {
  const len = Math.max(24, Math.min(54, Math.min(w, h) * 0.22));
  ctx.save();
  ctx.fillStyle = 'rgba(92, 225, 255, 0.06)';
  ctx.fillRect(x, y, w, h);

  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);

  ctx.strokeStyle = '#5ce1ff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'square';
  const corners = [
    [x, y + len, x, y, x + len, y],
    [x + w - len, y, x + w, y, x + w, y + len],
    [x, y + h - len, x, y + h, x + len, y + h],
    [x + w - len, y + h, x + w, y + h, x + w, y + h - len],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  ctx.font = '700 22px "Rajdhani", "Noto Sans TC", "Noto Sans JP", sans-serif';
  ctx.fillStyle = '#5ce1ff';
  ctx.fillText(label, x, Math.max(106, y - 14));
  ctx.restore();
}

export interface ExportCardOptions {
  profile: AppraisalProfile;
  locale: Locale;
  video?: HTMLVideoElement | null;
  photo?: HTMLImageElement | null;
  mirrored?: boolean;
  faceBox?: ScreenBox | null;
  viewport?: { width: number; height: number };
  /** When set, exports real measured optical telemetry instead of profile vectors. */
  liveOptics?: LiveOpticsSnapshot | null;
}

function drawTrajectoryOnExport(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  profile: AppraisalProfile,
  title: string,
  fontFamily: string,
  numFamily: string,
) {
  const pts = computeTrajectory(profile);
  ctx.save();
  ctx.fillStyle = 'rgba(2, 9, 22, 0.78)';
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = `700 18px ${fontFamily}`;
  ctx.fillStyle = '#9be8ff';
  ctx.fillText(title, x + 18, y + 26);

  ctx.textAlign = 'right';
  ctx.font = `700 18px ${numFamily}`;
  ctx.fillStyle = '#f6c967';
  ctx.fillText(`24M +${pts.m24 - pts.now}`, x + w - 18, y + 26);
  ctx.fillStyle = '#5ce1ff';
  ctx.fillText(`12M +${pts.m12 - pts.now}`, x + w - 108, y + 26);
  ctx.textAlign = 'left';

  const px = x + 22;
  const py = y + 40;
  const pw = w - 44;
  const ph = h - 62;
  const minVal = Math.max(20, pts.now - 10);
  const maxVal = Math.min(100, Math.max(pts.m24 + 8, pts.now + 20));
  const yOf = (val: number) =>
    py + ph - ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / Math.max(1, maxVal - minVal)) * ph;

  const x0 = px;
  const x6 = px + pw * 0.25;
  const x12 = px + pw * 0.5;
  const x18 = px + pw * 0.75;
  const x24 = px + pw;

  ctx.strokeStyle = 'rgba(92, 225, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, py + ph);
  ctx.lineTo(x24, py + ph);
  ctx.stroke();

  // Baseline dashed line
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(148, 197, 238, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, yOf(pts.now));
  ctx.lineTo(x24, yOf(pts.baseline24));
  ctx.stroke();
  ctx.setLineDash([]);

  // Upside gradient area + curve
  const grad = ctx.createLinearGradient(0, py, 0, py + ph);
  grad.addColorStop(0, 'rgba(92, 225, 255, 0.32)');
  grad.addColorStop(1, 'rgba(92, 225, 255, 0.02)');
  ctx.beginPath();
  ctx.moveTo(x0, yOf(pts.now));
  ctx.bezierCurveTo(x6, yOf(pts.m6), x6, yOf(pts.m6), x12, yOf(pts.m12));
  ctx.bezierCurveTo(x18, yOf(pts.m18), x18, yOf(pts.m18), x24, yOf(pts.m24));
  ctx.lineTo(x24, py + ph);
  ctx.lineTo(x0, py + ph);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x0, yOf(pts.now));
  ctx.bezierCurveTo(x6, yOf(pts.m6), x6, yOf(pts.m6), x12, yOf(pts.m12));
  ctx.bezierCurveTo(x18, yOf(pts.m18), x18, yOf(pts.m18), x24, yOf(pts.m24));
  ctx.strokeStyle = '#5ce1ff';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Dots & labels
  const markers: Array<[number, number, string, string, CanvasTextAlign]> = [
    [x0, pts.now, '#eef8ff', `NOW ${pts.now}`, 'left'],
    [x12, pts.m12, '#5ce1ff', `12M ${pts.m12}`, 'center'],
    [x24, pts.m24, '#f6c967', `24M ${pts.m24}`, 'right'],
  ];
  for (const [mx, mv, clr, lbl, align] of markers) {
    ctx.fillStyle = clr;
    ctx.beginPath();
    ctx.arc(mx, yOf(mv), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 15px ${numFamily}`;
    ctx.textAlign = align;
    ctx.fillText(lbl, mx, y + h - 8);
  }
  ctx.restore();
}

/**
 * Generates a high-resolution (1080x1350) Obsidian Telemetry Card PNG
 * directly via Canvas 2D — zero html2canvas bloat, zero tainted-canvas issues.
 */
export async function renderAppraisalCardPng(options: ExportCardOptions): Promise<Blob> {
  const { profile, locale, video, photo, mirrored = false, faceBox, viewport, liveOptics } = options;
  const text = UI_TEXT[locale];
  const fontFamily =
    locale === 'ja'
      ? '"Noto Sans JP", "Hiragino Kaku Gothic ProN", system-ui, sans-serif'
      : '"Noto Sans TC", "PingFang TC", system-ui, sans-serif';
  const numFamily = '"Rajdhani", "Barlow Condensed", sans-serif';

  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Render cleanly with system fonts if font promise fails.
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // 1. Base Backdrop (live camera snapshot, uploaded photo, or deep-blue hologram grid)
  const hasLiveVideo = Boolean(video && video.readyState >= 2 && video.videoWidth > 0);
  const hasPhoto = Boolean(!hasLiveVideo && photo && photo.complete && photo.naturalWidth > 0);
  if (hasLiveVideo && video) {
    const scale = Math.max(CARD_W / video.videoWidth, CARD_H / video.videoHeight);
    const drawW = video.videoWidth * scale;
    const drawH = video.videoHeight * scale;
    const dx = (CARD_W - drawW) / 2;
    const dy = (CARD_H - drawH) / 2;

    ctx.save();
    if (mirrored) {
      ctx.translate(CARD_W, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, dx, dy, drawW, drawH);
    ctx.restore();

    const tint = ctx.createLinearGradient(0, 0, 0, CARD_H);
    tint.addColorStop(0, 'rgba(2, 7, 18, 0.28)');
    tint.addColorStop(0.4, 'rgba(2, 7, 18, 0.54)');
    tint.addColorStop(1, 'rgba(2, 7, 18, 0.96)');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  } else if (hasPhoto && photo) {
    const scale = Math.max(CARD_W / photo.naturalWidth, CARD_H / photo.naturalHeight);
    const drawW = photo.naturalWidth * scale;
    const drawH = photo.naturalHeight * scale;
    const dx = (CARD_W - drawW) / 2;
    const dy = (CARD_H - drawH) / 2;
    ctx.drawImage(photo, dx, dy, drawW, drawH);

    const tint = ctx.createLinearGradient(0, 0, 0, CARD_H);
    tint.addColorStop(0, 'rgba(2, 7, 18, 0.26)');
    tint.addColorStop(0.4, 'rgba(2, 7, 18, 0.52)');
    tint.addColorStop(1, 'rgba(2, 7, 18, 0.96)');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    bg.addColorStop(0, '#01040b');
    bg.addColorStop(0.48, '#040e21');
    bg.addColorStop(1, '#01040a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Subtle cold obsidian optical glow
    const rad = ctx.createRadialGradient(CARD_W * 0.5, 290, 30, CARD_W * 0.5, 290, 420);
    rad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
    rad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Hairline telemetry grid
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CARD_W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CARD_H);
      ctx.stroke();
    }
    for (let y = 0; y <= CARD_H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CARD_W, y);
      ctx.stroke();
    }

    // Stylized silhouette target inside upper frame
    const sx = CARD_W * 0.5;
    const sy = 272;
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.42)';
    ctx.fillStyle = 'rgba(10, 38, 76, 0.26)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 34, 72, 90, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(sx, sy + 122, 128, 58, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Reticle overlay
  if ((hasLiveVideo || hasPhoto) && faceBox && viewport && viewport.width > 0 && viewport.height > 0) {
    const rx = (faceBox.x / viewport.width) * CARD_W;
    const ry = (faceBox.y / viewport.height) * CARD_H;
    const rw = (faceBox.width / viewport.width) * CARD_W;
    const rh = (faceBox.height / viewport.height) * CARD_H;
    if (ry < 560) {
      drawReticleOnExport(ctx, rx, ry, rw, rh, `TARGET ${Math.round(faceBox.confidence * 100)}%`);
    }
  } else if (!hasLiveVideo && !hasPhoto) {
    drawReticleOnExport(ctx, CARD_W * 0.5 - 165, 130, 330, 316, text.demoTargetLabel);
  }

  // 3. Top watermark bar
  ctx.save();
  ctx.font = `700 26px ${fontFamily}`;
  const brandW = ctx.measureText(text.brandTitle).width;
  ctx.font = `600 22px ${numFamily}`;
  const subW = ctx.measureText(text.brandSub).width;
  const pillW = Math.ceil(102 + brandW + 14 + subW + 26 - 48);

  ctx.fillStyle = 'rgba(6, 22, 48, 0.72)';
  roundRectPath(ctx, 48, 42, pillW, 52, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#5ce1ff';
  ctx.beginPath();
  ctx.arc(80, 68, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `700 26px ${fontFamily}`;
  ctx.fillStyle = '#eef8ff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.brandTitle, 102, 69);

  ctx.font = `600 22px ${numFamily}`;
  ctx.fillStyle = 'rgba(198, 229, 255, 0.75)';
  ctx.fillText(text.brandSub, 102 + brandW + 14, 70);
  ctx.restore();

  // 4. Obsidian Telemetry Panel
  const px = 54;
  const py = 446;
  const pw = CARD_W - px * 2;
  const ph = 836;

  // Outer subtle glow
  ctx.save();
  ctx.shadowColor = 'rgba(56, 189, 248, 0.24)';
  ctx.shadowBlur = 28;
  chamferPath(ctx, px, py, pw, ph, 22);
  const panelGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  panelGrad.addColorStop(0, 'rgba(5, 14, 30, 0.92)');
  panelGrad.addColorStop(1, 'rgba(2, 7, 18, 0.96)');
  ctx.fillStyle = panelGrad;
  ctx.fill();
  ctx.restore();

  // Scanlines inside panel
  ctx.save();
  chamferPath(ctx, px, py, pw, ph, 22);
  ctx.clip();
  ctx.fillStyle = 'rgba(92, 225, 255, 0.02)';
  for (let y = py; y < py + ph; y += 8) {
    ctx.fillRect(px, y, pw, 1.5);
  }
  ctx.restore();

  // Crisp cyan chamfer border
  chamferPath(ctx, px, py, pw, ph, 22);
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.56)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = px + 44;
  const innerW = pw - 88;
  let curY = py + 34;

  // Branch A: Honest Live Optics Telemetry Snapshot (zero fake stats!)
  if (liveOptics) {
    ctx.save();
    ctx.font = `600 19px ${fontFamily}`;
    const chipW = ctx.measureText(text.opticsChip).width + 28;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
    roundRectPath(ctx, innerX, curY, chipW, 32, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#bbf7d0';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.opticsChip, innerX + 14, curY + 17);
    ctx.restore();

    curY += 66;
    ctx.fillStyle = '#eef8ff';
    ctx.font = `900 42px ${fontFamily}`;
    ctx.fillText(text.opticsTitle, innerX, curY);
    curY += 30;
    ctx.font = `500 20px ${fontFamily}`;
    ctx.fillStyle = 'rgba(154, 199, 236, 0.78)';
    ctx.fillText(text.opticsSub, innerX, curY);

    curY += 22;
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, curY);
    ctx.lineTo(innerX + innerW, curY);
    ctx.stroke();

    curY += 36;
    const opticsRows: Array<[string, string, number]> = [
      [text.opticsLabels.gaze, 'GAZE', liveOptics.gaze],
      [text.opticsLabels.stability, 'STAB', liveOptics.stability],
      [text.opticsLabels.lighting, 'LIGHT', liveOptics.lighting],
      [text.opticsLabels.expression, 'EXPR', liveOptics.expression],
    ];
    for (const [labelZh, labelEn, val] of opticsRows) {
      ctx.font = `700 24px ${fontFamily}`;
      ctx.fillStyle = '#eef8ff';
      ctx.fillText(labelZh, innerX, curY);
      const lw = ctx.measureText(labelZh).width;
      ctx.font = `600 20px ${numFamily}`;
      ctx.fillStyle = 'rgba(154, 199, 236, 0.65)';
      ctx.fillText(labelEn, innerX + lw + 10, curY);

      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = `700 28px ${numFamily}`;
      ctx.fillStyle = val >= 80 ? '#4ade80' : val >= 58 ? '#5ce1ff' : '#fbbf24';
      ctx.fillText(`${val}`, innerX + innerW, curY);
      ctx.restore();

      const barY = curY + 12;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      roundRectPath(ctx, innerX, barY, innerW, 16, 4);
      ctx.fill();
      ctx.fillStyle = val >= 80 ? '#4ade80' : val >= 58 ? '#5ce1ff' : '#fbbf24';
      roundRectPath(ctx, innerX, barY, (innerW * val) / 100, 16, 4);
      ctx.fill();

      curY += 74;
    }

    // Geometry readout strip
    const cells: Array<[string, string]> = [
      ['YAW / PITCH / ROLL', `${liveOptics.pose.yaw >= 0 ? '+' : ''}${liveOptics.pose.yaw}° / ${liveOptics.pose.pitch >= 0 ? '+' : ''}${liveOptics.pose.pitch}° / ${liveOptics.pose.roll >= 0 ? '+' : ''}${liveOptics.pose.roll}°`],
      ['DIST / LUMA', `~${liveOptics.pose.distanceM.toFixed(2)}m · Y${liveOptics.luma}`],
      ['BLINKS / MIN', `${liveOptics.blinksPerMin}`],
      ['FRAMING / STATE', `${text.opticsFraming[liveOptics.framing]} · ${text.opticsExprStates[liveOptics.exprState]}`],
    ];
    const cw = (innerW - 14) / 2;
    cells.forEach(([k, v], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = innerX + col * (cw + 14);
      const cy = curY + row * 94;
      ctx.fillStyle = 'rgba(4, 16, 36, 0.72)';
      roundRectPath(ctx, cx, cy, cw, 78, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = `600 15px ${numFamily}`;
      ctx.fillStyle = 'rgba(154, 199, 236, 0.7)';
      ctx.fillText(k, cx + 16, cy + 28);
      ctx.font = `700 22px ${fontFamily}`;
      ctx.fillStyle = '#eef8ff';
      ctx.fillText(wrapText(ctx, v, cw - 32, 1)[0] ?? '', cx + 16, cy + 58);
    });

    curY += 206;
    ctx.font = `500 19px ${fontFamily}`;
    ctx.fillStyle = 'rgba(154, 199, 236, 0.7)';
    ctx.fillText(wrapText(ctx, text.opticsNotice, innerW, 2)[0] ?? '', innerX, curY);
  } else {
    // Source pill + APEX/PRIME badge
    const overall = getOverallRank(profile);
    const overallClr = rankColor(overall);

    ctx.save();
    ctx.font = `600 19px ${fontFamily}`;
    const chipW = ctx.measureText(profile.sourceLabel).width + 26;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    roundRectPath(ctx, innerX, curY, chipW, 32, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#a8ecff';
    ctx.textBaseline = 'middle';
    ctx.fillText(profile.sourceLabel, innerX + 13, curY + 17);

    if (overall === 'S' || overall === 'A') {
      const rText = overall === 'S' ? 'APEX' : 'PRIME';
      const rw = ctx.measureText(rText).width + 20;
      const rx = innerX + chipW + 10;
      ctx.fillStyle = overall === 'S' ? '#f6c967' : '#5ce1ff';
      roundRectPath(ctx, rx, curY, rw, 32, 5);
      ctx.fill();
      ctx.fillStyle = '#061020';
      ctx.font = `700 17px ${numFamily}`;
      ctx.fillText(rText, rx + 10, curY + 17);
    }
    ctx.restore();

    // Overall rank badge on right
    const badgeSize = 90;
    const badgeX = innerX + innerW - badgeSize;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 9, 22, 0.88)';
    roundRectPath(ctx, badgeX, curY, badgeSize, badgeSize, 10);
    ctx.fill();
    ctx.strokeStyle = overallClr;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(198, 229, 255, 0.78)';
    ctx.font = `600 17px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(text.overallLabel, badgeX + badgeSize / 2, curY + 24);
    ctx.fillStyle = overallClr;
    ctx.font = `700 50px ${numFamily}`;
    ctx.fillText(overall, badgeX + badgeSize / 2, curY + 72);
    ctx.restore();

    // Name & Title
    curY += 66;
    ctx.save();
    const maxNameW = innerW - badgeSize - 24;
    let nameSize = 42;
    ctx.font = `900 ${nameSize}px ${fontFamily}`;
    while (nameSize > 26 && ctx.measureText(profile.name).width > maxNameW) {
      nameSize -= 2;
      ctx.font = `900 ${nameSize}px ${fontFamily}`;
    }
    ctx.fillStyle = '#eef8ff';
    ctx.fillText(profile.name, innerX, curY);
    curY += 30;
    ctx.font = `500 20px ${fontFamily}`;
    ctx.fillStyle = 'rgba(198, 229, 255, 0.78)';
    const titleLine = wrapText(ctx, `${profile.titleZh}  ${profile.titleEn}`, maxNameW, 1)[0] ?? '';
    ctx.fillText(titleLine, innerX, curY);
    ctx.restore();

    // Divider
    curY += 20;
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, curY);
    ctx.lineTo(innerX + innerW, curY);
    ctx.stroke();

    // 4 Core Stat rows
    curY += 26;
    for (const { key } of STAT_META) {
      const { current, max } = profile.stats[key];
      const statRank = getRank(max);
      const gap = max - current;
      const label = text.statLabels[key];

      ctx.font = `700 23px ${fontFamily}`;
      ctx.fillStyle = '#eef8ff';
      ctx.fillText(label.main, innerX, curY);
      const zhW = ctx.measureText(label.main).width;
      ctx.font = `600 20px ${numFamily}`;
      ctx.fillStyle = 'rgba(154, 199, 236, 0.65)';
      ctx.fillText(label.en, innerX + zhW + 10, curY);

      ctx.save();
      ctx.textAlign = 'right';
      const rightX = innerX + innerW;
      ctx.font = `700 26px ${numFamily}`;
      ctx.fillStyle = rankColor(statRank);
      ctx.fillText(statRank, rightX, curY);

      let cursorX = rightX - 28;
      if (gap >= 18) {
        ctx.font = `700 18px ${numFamily}`;
        ctx.fillStyle = '#f6c967';
        ctx.fillText(`+${gap}`, cursorX, curY - 1);
        cursorX -= 46;
      }

      ctx.font = `600 23px ${numFamily}`;
      ctx.fillStyle = '#9be8ff';
      ctx.fillText(`/ ${max}`, cursorX, curY);
      const maxW = ctx.measureText(`/ ${max}`).width;
      ctx.font = `700 27px ${numFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${current}`, cursorX - maxW - 6, curY);
      ctx.restore();

      const barY = curY + 10;
      const barH = 15;
      ctx.fillStyle = 'rgba(1, 6, 16, 0.88)';
      roundRectPath(ctx, innerX, barY, innerW, barH, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawHatchedRect(ctx, innerX, barY, (innerW * max) / 100, barH);

      const curGrad = ctx.createLinearGradient(innerX, barY, innerX + (innerW * current) / 100, barY);
      curGrad.addColorStop(0, '#0ea5e9');
      curGrad.addColorStop(1, '#5ce1ff');
      ctx.fillStyle = curGrad;
      ctx.fillRect(innerX, barY, (innerW * current) / 100, barH);

      curY += 52;
    }

    // Legend
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = `500 16px ${fontFamily}`;
    ctx.fillStyle = 'rgba(154, 199, 236, 0.65)';
    ctx.fillText(`■ ${text.legendCurrent}   ▤ ${text.legendPotential}`, innerX + innerW, curY - 2);
    ctx.restore();

    // Ambition / Drift box
    curY += 12;
    const ambClr = ambitionColor(profile.ambition.score);
    const ambH = 104;
    ctx.save();
    ctx.fillStyle =
      getAmbitionLevel(profile.ambition.score) === 'critical'
        ? 'rgba(48, 10, 20, 0.62)'
        : 'rgba(2, 9, 22, 0.78)';
    roundRectPath(ctx, innerX, curY, innerW, ambH, 8);
    ctx.fill();
    ctx.strokeStyle = ambClr;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `700 20px ${fontFamily}`;
    ctx.fillStyle = ambClr;
    ctx.fillText(`▲ ${text.ambitionLabel}`, innerX + 18, curY + 30);

    const badgeText = profile.ambition.badgeLabelZh;
    ctx.font = `700 17px ${fontFamily}`;
    const bW = ctx.measureText(badgeText).width + 20;
    ctx.fillStyle = ambClr;
    roundRectPath(ctx, innerX + innerW - bW - 16, curY + 12, bW, 25, 4);
    ctx.fill();
    ctx.fillStyle = '#061020';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, innerX + innerW - bW - 6, curY + 25);

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'right';
    ctx.font = `700 25px ${numFamily}`;
    ctx.fillStyle = ambClr;
    ctx.fillText(`${profile.ambition.score}%`, innerX + innerW - bW - 26, curY + 31);
    ctx.textAlign = 'left';

    const abY = curY + 44;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRectPath(ctx, innerX + 18, abY, innerW - 36, 7, 3);
    ctx.fill();
    ctx.fillStyle = ambClr;
    roundRectPath(ctx, innerX + 18, abY, ((innerW - 36) * profile.ambition.score) / 100, 7, 3);
    ctx.fill();

    ctx.font = `500 19px ${fontFamily}`;
    ctx.fillStyle = '#eef8ff';
    const quoteLines = wrapText(ctx, profile.ambition.tagline, innerW - 36, 1);
    ctx.fillText(quoteLines[0] ?? '', innerX + 18, curY + 80);
    ctx.restore();

    // 12 / 24 Month Trajectory Curve
    curY += ambH + 14;
    drawTrajectoryOnExport(
      ctx,
      innerX,
      curY,
      innerW,
      112,
      profile,
      text.trajectoryTitle,
      fontFamily,
      numFamily,
    );

    // Aptitudes strip
    curY += 112 + 14;
    const aptCount = Math.min(4, profile.aptitudes.length);
    const aptGap = 12;
    const aptW = (innerW - aptGap * (aptCount - 1)) / aptCount;
    for (let i = 0; i < aptCount; i += 1) {
      const apt = profile.aptitudes[i];
      const ax = innerX + i * (aptW + aptGap);
      ctx.save();
      ctx.fillStyle = 'rgba(3, 12, 28, 0.84)';
      roundRectPath(ctx, ax, curY, aptW, 62, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `600 19px ${fontFamily}`;
      ctx.fillStyle = 'rgba(198, 229, 255, 0.85)';
      ctx.fillText(apt.labelZh, ax + 14, curY + 27);
      ctx.font = `600 15px ${numFamily}`;
      ctx.fillStyle = 'rgba(154, 199, 236, 0.62)';
      ctx.fillText(apt.labelEn, ax + 14, curY + 48);

      ctx.textAlign = 'right';
      ctx.font = `700 30px ${numFamily}`;
      ctx.fillStyle = rankColor(apt.rank);
      ctx.fillText(apt.rank, ax + aptW - 14, curY + 41);
      ctx.restore();
    }

    // Signal / Rare Trait strip (no legacy star glyph)
    curY += 62 + 14;
    ctx.save();
    ctx.fillStyle = 'rgba(246, 201, 103, 0.06)';
    roundRectPath(ctx, innerX, curY, innerW, 82, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 201, 103, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f6c967';
    ctx.fillRect(innerX + 14, curY + 18, 4, 46);

    ctx.font = `700 22px ${fontFamily}`;
    ctx.fillStyle = '#fff3d1';
    ctx.fillText(profile.rareTrait.nameZh, innerX + 28, curY + 33);
    ctx.font = `700 23px ${numFamily}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = rankColor(profile.rareTrait.tier);
    ctx.fillText(profile.rareTrait.tier, innerX + innerW - 18, curY + 33);

    ctx.textAlign = 'left';
    ctx.font = `400 18px ${fontFamily}`;
    ctx.fillStyle = 'rgba(198, 229, 255, 0.8)';
    const descLine = wrapText(ctx, profile.rareTrait.description, innerW - 50, 1)[0] ?? '';
    ctx.fillText(descLine, innerX + 28, curY + 62);
    ctx.restore();
  }

  // 5. Footer watermark
  ctx.save();
  ctx.font = `500 18px ${fontFamily}`;
  ctx.fillStyle = 'rgba(154, 199, 236, 0.56)';
  const dateStr = new Date().toISOString().slice(0, 10);
  ctx.fillText(`kantei-eye  ·  ${dateStr}`, 56, CARD_H - 30);
  ctx.textAlign = 'right';
  ctx.fillText(text.exportFooterNote, CARD_W - 56, CARD_H - 30);
  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))),
      'image/png',
      1,
    );
  });
}
