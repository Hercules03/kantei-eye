import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import type { TrackedFace } from '../lib/faceTracker';
import type { LiveOpticsSnapshot } from '../lib/liveOptics';
import type { DailyOpticsEntry } from '../lib/opticsHistory';
import type { VoiceCoachMetrics } from '../lib/voiceCoach';
import { AppraisalHud } from './AppraisalHud';

interface FaceOverlayProps {
  faces: TrackedFace[];
  activeSlotId: number | null;
  onSelectFace: (slotId: number) => void;
  viewport: { width: number; height: number };
  profile: AppraisalProfile;
  locale: Locale;
  scanKey: string;
  isDemo: boolean;
  /** True when user is on live camera with 3D facial wireframe active. */
  meshActive?: boolean;
  /** True when Waveguide monochrome emerald smart-glass mode is active. */
  waveguide?: boolean;
  /** True when user is on live camera but no face is currently locked. */
  isSearchingFace: boolean;
  isSaved?: boolean;
  onSaveRetainer?: () => void;
  onHudTopChange?: (topPx: number) => void;
  opticsMode?: boolean;
  liveOptics?: LiveOpticsSnapshot | null;
  onBindData?: () => void;
  voiceCoachActive?: boolean;
  voiceCoach?: VoiceCoachMetrics | null;
  onToggleVoiceCoach?: () => void;
  opticsHistory?: DailyOpticsEntry[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function FaceOverlay({
  faces,
  activeSlotId,
  onSelectFace,
  viewport,
  profile,
  locale,
  scanKey,
  isDemo,
  meshActive = false,
  waveguide = false,
  isSearchingFace,
  isSaved,
  onSaveRetainer,
  onHudTopChange,
  opticsMode = false,
  liveOptics = null,
  onBindData,
  voiceCoachActive = false,
  voiceCoach = null,
  onToggleVoiceCoach,
  opticsHistory = [],
}: FaceOverlayProps) {
  const text = UI_TEXT[locale];
  const isWide = viewport.width >= 740 && viewport.width > viewport.height * 0.9;
  const hudAnchorRef = useRef<HTMLDivElement | null>(null);
  const [measuredRect, setMeasuredRect] = useState<{ top: number; height: number }>(() => ({
    top: isWide ? 140 : viewport.height - 270,
    height: isWide ? 470 : 196,
  }));
  const [mobileExpanded, setMobileExpanded] = useState(false);

  useEffect(() => {
    if (isWide) setMobileExpanded(false);
  }, [isWide]);

  useEffect(() => {
    const el = hudAnchorRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 80) {
        const top = Math.round(rect.top);
        setMeasuredRect({
          top,
          height: Math.round(rect.height),
        });
        onHudTopChange?.(top);
      }
    };
    measure();
    const rafId = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [isWide, mobileExpanded, scanKey, viewport.height, viewport.width, onHudTopChange]);

  const activeFace =
    faces.find((f) => f.slotId === activeSlotId) ?? (faces.length > 0 ? faces[0] : null);

  const panelWidth = isWide
    ? clamp(Math.round(viewport.width * 0.28), 320, 386)
    : clamp(viewport.width - 24, 280, 410);
  const estimatedPanelHeight = measuredRect.height;

  let panelLeft = Math.round((viewport.width - panelWidth) / 2);
  let panelTop = Math.round(viewport.height - estimatedPanelHeight - 98);
  let panelAnchorX = panelLeft + panelWidth / 2;
  let panelAnchorY = panelTop;

  let reticleAnchorX = viewport.width * 0.5;
  let reticleAnchorY = viewport.height * 0.32;

  if (activeFace) {
    const faceCenterX = activeFace.x + activeFace.width / 2;
    const faceCenterY = activeFace.y + activeFace.height / 2;

    if (isWide) {
      const gap = 36;
      const roomRight = viewport.width - (activeFace.x + activeFace.width) - gap - 20;
      const placeRight = roomRight >= panelWidth || faceCenterX < viewport.width * 0.52;

      if (placeRight) {
        panelLeft = clamp(
          activeFace.x + activeFace.width + gap,
          20,
          viewport.width - panelWidth - 20,
        );
        reticleAnchorX = activeFace.x + activeFace.width;
        panelAnchorX = panelLeft;
      } else {
        panelLeft = clamp(
          activeFace.x - gap - panelWidth,
          20,
          viewport.width - panelWidth - 20,
        );
        reticleAnchorX = activeFace.x;
        panelAnchorX = panelLeft + panelWidth;
      }

      panelTop = clamp(
        faceCenterY - estimatedPanelHeight * 0.44,
        74,
        Math.max(74, viewport.height - estimatedPanelHeight - 98),
      );
      reticleAnchorY = clamp(activeFace.y + activeFace.height * 0.32, 80, viewport.height - 120);
      panelAnchorY = clamp(panelTop + 20, 82, viewport.height - 140);
    } else {
      panelLeft = Math.round((viewport.width - panelWidth) / 2);
      panelTop = measuredRect.top;
      reticleAnchorX = faceCenterX;
      reticleAnchorY = activeFace.y + activeFace.height;
      panelAnchorX = clamp(faceCenterX, panelLeft + 36, panelLeft + panelWidth - 36);
      panelAnchorY = panelTop + 2;
    }
  } else if (isWide) {
    panelLeft = Math.round(viewport.width - panelWidth - 32);
    panelTop = clamp(Math.round((viewport.height - estimatedPanelHeight) / 2), 76, 220);
  }

  const tetherElbowX = isWide
    ? reticleAnchorX + (panelAnchorX - reticleAnchorX) * 0.42
    : reticleAnchorX;
  const tetherElbowY = isWide
    ? reticleAnchorY
    : reticleAnchorY + (panelAnchorY - reticleAnchorY) * 0.46;

  // Subtle RK800 3D spatial glass parallax tilt reacting to face screen coordinates
  let tiltY = 0;
  let tiltX = 2.2;
  if (activeFace && viewport.width > 0 && viewport.height > 0) {
    const nx = (activeFace.x + activeFace.width / 2) / viewport.width - 0.5;
    const ny = (activeFace.y + activeFace.height / 2) / viewport.height - 0.42;
    tiltY = clamp(nx * 9, -3.6, 3.6);
    tiltX = clamp(2.4 - ny * 7, -2.5, 4.5);
  }

  const panelStyle: CSSProperties = isWide
    ? {
        position: 'fixed',
        left: `${Math.round(panelLeft)}px`,
        top: `${Math.round(panelTop)}px`,
        width: `${panelWidth}px`,
        transform: `perspective(960px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`,
      }
    : {
        position: 'fixed',
        left: '50%',
        bottom: 'calc(66px + env(safe-area-inset-bottom, 0px))',
        transform: `translateX(-50%) perspective(960px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`,
        width: `${panelWidth}px`,
      };

  const clipBottomPx = !isWide ? Math.max(0, viewport.height - measuredRect.top) : 0;
  const svgClipStyle: CSSProperties | undefined = !isWide
    ? { clipPath: `inset(0 0 ${clipBottomPx}px 0)` }
    : undefined;

  const frameStroke = waveguide ? 'rgba(92, 255, 157, 0.24)' : 'rgba(186, 240, 255, 0.16)';

  return (
    <div className="overlay-layer" aria-live="polite">
      {/* Subtle Diegetic Optical Viewfinder Registration Frame (zero GPU cost) */}
      <svg
        className="viewfinder-frame-svg"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        aria-hidden="true"
      >
        <g stroke={frameStroke} strokeWidth="1" fill="none">
          {/* 4 outer lens registration corners */}
          <path d={`M 14 70 L 14 54 L 30 54`} />
          <path d={`M ${viewport.width - 30} 54 L ${viewport.width - 14} 54 L ${viewport.width - 14} 70`} />
          <path d={`M 14 ${viewport.height - 86} L 14 ${viewport.height - 70} L 30 ${viewport.height - 70}`} />
          <path d={`M ${viewport.width - 30} ${viewport.height - 70} L ${viewport.width - 14} ${viewport.height - 70} L ${viewport.width - 14} ${viewport.height - 86}`} />
          {/* Side vertical micro scale ticks */}
          {[0.3, 0.38, 0.46, 0.54, 0.62].map((ratio) => {
            const ty = Math.round(viewport.height * ratio);
            const len = ratio === 0.46 ? 9 : 4;
            return (
              <g key={ratio}>
                <line x1="14" y1={ty} x2={14 + len} y2={ty} />
                <line x1={viewport.width - 14 - len} y1={ty} x2={viewport.width - 14} y2={ty} />
              </g>
            );
          })}
        </g>
      </svg>

      {/* SVG reticles & tether */}
      <svg
        className="overlay-svg"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        style={svgClipStyle}
        aria-hidden="true"
      >
        {faces.map((face, idx) => {
          const isActive = activeFace?.slotId === face.slotId;
          const hideBox = isActive && meshActive;
          const cx = face.x + face.width / 2;
          const cy = face.y + face.height / 2;
          const ringR = Math.max(face.width, face.height) * 0.54;
          const accent = waveguide ? '#5cff9d' : '#7ae8ff';
          const tagLabel = isActive
            ? isDemo
              ? text.demoTargetLabel
              : !opticsMode && profile.source !== 'preset' && profile.source !== 'random'
                ? `LINKED · ${profile.titleEn.startsWith('@') ? profile.titleEn : profile.name.slice(0, 14)}`
                : `RK-LOCK ${Math.round(face.confidence * 100)}%`
            : `#${idx + 1} ${text.tapTargetHint}`;

          // Leader callout anchored cleanly off upper-right arc when room allows
          const calloutRight = cx + ringR * 0.72 + 118 < viewport.width;
          const leaderStartX = cx + (calloutRight ? ringR * 0.68 : -ringR * 0.68);
          const leaderStartY = Math.max(66, cy - ringR * 0.64);
          const leaderEndX = leaderStartX + (calloutRight ? 26 : -26);
          const leaderEndY = Math.max(62, leaderStartY - 14);

          return (
            <g className={isActive ? 'reticle-group' : 'reticle-group--idle'} key={face.slotId}>
              {/* Connor RK800 concentric optical open arcs on active target */}
              {isActive && (
                <g opacity={hideBox ? 0.58 : 0.84}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={ringR}
                    fill="none"
                    stroke={accent}
                    strokeWidth="1.15"
                    strokeDasharray={`${Math.round(ringR * 0.75)} ${Math.round(ringR * 0.42)}`}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={ringR + 6}
                    fill="none"
                    stroke={waveguide ? 'rgba(92,255,157,0.32)' : 'rgba(216,246,255,0.28)'}
                    strokeWidth="0.8"
                    strokeDasharray="3 8"
                  />
                  {/* Diagonal diegetic leader line to floating tag */}
                  <polyline
                    points={`${leaderStartX},${leaderStartY} ${leaderEndX},${leaderEndY} ${leaderEndX + (calloutRight ? 18 : -18)},${leaderEndY}`}
                    fill="none"
                    stroke={accent}
                    strokeWidth="1.1"
                  />
                  <circle cx={leaderStartX} cy={leaderStartY} r="2.2" fill={accent} />
                </g>
              )}

              {!isActive && (
                <CornerBrackets
                  x={face.x}
                  y={face.y}
                  w={face.width}
                  h={face.height}
                  color={waveguide ? 'rgba(92, 255, 157, 0.45)' : 'rgba(186, 238, 255, 0.52)'}
                  thin={true}
                />
              )}

              <text
                x={isActive ? leaderEndX + (calloutRight ? 22 : -22) : face.x}
                y={isActive ? leaderEndY + 4 : Math.max(76, face.y - 8)}
                textAnchor={isActive && !calloutRight ? 'end' : 'start'}
                className={isActive ? 'reticle-tag' : 'reticle-tag reticle-tag--idle'}
              >
                {tagLabel}
              </text>
            </g>
          );
        })}

        {activeFace && (isWide || reticleAnchorY < panelAnchorY - 20) && (
          <g className="tether-group">
            <polyline
              points={`${reticleAnchorX},${reticleAnchorY} ${tetherElbowX},${tetherElbowY} ${panelAnchorX},${panelAnchorY}`}
              fill="none"
              stroke={waveguide ? 'rgba(92, 255, 157, 0.72)' : 'rgba(92, 225, 255, 0.72)'}
              strokeWidth={waveguide ? '1.1' : '1.5'}
            />
            <circle cx={reticleAnchorX} cy={reticleAnchorY} r={waveguide ? '2.5' : '3.5'} fill={waveguide ? '#5cff9d' : '#5ce1ff'} />
            <circle cx={panelAnchorX} cy={panelAnchorY} r={waveguide ? '2.5' : '3.5'} fill={waveguide ? '#5cff9d' : '#5ce1ff'} />
          </g>
        )}
      </svg>

      {/* Transparent tap hit-targets over inactive faces so user can tap any person to switch */}
      <div className="face-hits-layer" style={svgClipStyle}>
        {faces.map((face, idx) => {
          const isActive = activeFace?.slotId === face.slotId;
          if (isActive) return null;
          return (
            <button
              key={face.slotId}
              type="button"
              className="face-hit-target"
              aria-label={`#${idx + 1} ${text.tapTargetHint}`}
              onClick={() => onSelectFace(face.slotId)}
              style={{
                left: `${Math.round(face.x)}px`,
                top: `${Math.round(face.y)}px`,
                width: `${Math.round(face.width)}px`,
                height: `${Math.round(face.height)}px`,
              }}
            />
          );
        })}
      </div>

      {/* Subtle searching badge when camera is live without a detected face */}
      {isSearchingFace && faces.length === 0 && (
        <div className="searching-pill">
          <span className="searching-dot" aria-hidden="true" />
          {text.searchingFace}
        </div>
      )}

      {/* Floating holographic HUD panel */}
      <div className="hud-anchor" ref={hudAnchorRef} style={panelStyle}>
        <AppraisalHud
          profile={profile}
          locale={locale}
          scanKey={scanKey}
          compact={!isWide}
          expanded={mobileExpanded}
          onToggleExpand={() => setMobileExpanded((prev) => !prev)}
          isSaved={isSaved}
          onSaveRetainer={onSaveRetainer}
          opticsMode={opticsMode}
          liveOptics={liveOptics}
          onBindData={onBindData}
          voiceCoachActive={voiceCoachActive}
          voiceCoach={voiceCoach}
          onToggleVoiceCoach={onToggleVoiceCoach}
          opticsHistory={opticsHistory}
        />
      </div>
    </div>
  );
}

function CornerBrackets({
  x,
  y,
  w,
  h,
  color,
  thin = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  thin?: boolean;
}) {
  const len = clamp(Math.min(w, h) * (thin ? 0.14 : 0.22), 12, 30);
  const paths = [
    `M ${x} ${y + len} L ${x} ${y} L ${x + len} ${y}`,
    `M ${x + w - len} ${y} L ${x + w} ${y} L ${x + w} ${y + len}`,
    `M ${x} ${y + h - len} L ${x} ${y + h} L ${x + len} ${y + h}`,
    `M ${x + w - len} ${y + h} L ${x + w} ${y + h} L ${x + w} ${y + h - len}`,
  ];
  return (
    <>
      {paths.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={thin ? '1.35' : '2.5'}
          strokeLinecap="square"
        />
      ))}
    </>
  );
}
