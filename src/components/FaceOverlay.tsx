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
      panelAnchorY = clamp(panelTop + 88, 90, viewport.height - 140);
    } else {
      panelLeft = Math.round((viewport.width - panelWidth) / 2);
      panelTop = measuredRect.top;
      reticleAnchorX = faceCenterX;
      reticleAnchorY = activeFace.y + activeFace.height;
      panelAnchorX = clamp(faceCenterX, panelLeft + 36, panelLeft + panelWidth - 36);
      panelAnchorY = panelTop;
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

  const panelStyle: CSSProperties = isWide
    ? {
        position: 'fixed',
        left: `${Math.round(panelLeft)}px`,
        top: `${Math.round(panelTop)}px`,
        width: `${panelWidth}px`,
      }
    : {
        position: 'fixed',
        left: '50%',
        bottom: 'calc(60px + env(safe-area-inset-bottom, 0px))',
        transform: 'translateX(-50%)',
        width: `${panelWidth}px`,
      };

  const clipBottomPx = !isWide ? Math.max(0, viewport.height - measuredRect.top) : 0;
  const svgClipStyle: CSSProperties | undefined = !isWide
    ? { clipPath: `inset(0 0 ${clipBottomPx}px 0)` }
    : undefined;

  return (
    <div className="overlay-layer" aria-live="polite">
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
          return (
            <g className={isActive ? 'reticle-group' : 'reticle-group--idle'} key={face.slotId}>
              {!hideBox && (
                <rect
                  x={face.x}
                  y={face.y}
                  width={face.width}
                  height={face.height}
                  fill={isActive ? 'rgba(92, 225, 255, 0.04)' : 'rgba(92, 225, 255, 0.02)'}
                  stroke={isActive ? 'rgba(92, 225, 255, 0.35)' : 'rgba(148, 214, 246, 0.32)'}
                  strokeWidth="1"
                  strokeDasharray="6 5"
                />
              )}
              <CornerBrackets
                x={face.x}
                y={face.y}
                w={face.width}
                h={face.height}
                color={
                  waveguide
                    ? isActive
                      ? 'rgba(92, 255, 157, 0.9)'
                      : 'rgba(92, 255, 157, 0.45)'
                    : isActive
                      ? hideBox
                        ? 'rgba(92, 225, 255, 0.5)'
                        : '#5ce1ff'
                      : 'rgba(148, 214, 246, 0.62)'
                }
                thin={hideBox || waveguide}
              />
              <text
                x={face.x}
                y={Math.max(88, face.y - 8)}
                className={isActive ? 'reticle-tag' : 'reticle-tag reticle-tag--idle'}
              >
                {isActive
                  ? isDemo
                    ? text.demoTargetLabel
                    : !opticsMode && profile.source !== 'preset' && profile.source !== 'random'
                      ? `LINKED · ${profile.titleEn.startsWith('@') ? profile.titleEn : profile.name.slice(0, 14)}`
                      : `${hideBox ? 'LOCK' : 'TARGET'} ${Math.round(face.confidence * 100)}%`
                  : `#${idx + 1} ${text.tapTargetHint}`}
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
