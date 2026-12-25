import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import type { ScreenBox } from '../lib/faceTracker';
import { AppraisalHud } from './AppraisalHud';

interface FaceOverlayProps {
  faceBox: ScreenBox | null;
  viewport: { width: number; height: number };
  profile: AppraisalProfile;
  locale: Locale;
  scanKey: string;
  isDemo: boolean;
  /** True when user is on live camera but no face is currently locked. */
  isSearchingFace: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function FaceOverlay({
  faceBox,
  viewport,
  profile,
  locale,
  scanKey,
  isDemo,
  isSearchingFace,
}: FaceOverlayProps) {
  const text = UI_TEXT[locale];
  const isWide = viewport.width >= 740 && viewport.width > viewport.height * 0.9;
  const hudAnchorRef = useRef<HTMLDivElement | null>(null);
  const [measuredRect, setMeasuredRect] = useState<{ top: number; height: number }>(() => ({
    top: isWide ? 140 : viewport.height - 270,
    height: isWide ? 470 : 196,
  }));
  const [mobileExpanded, setMobileExpanded] = useState(false);

  // Collapse back to slim view when rotating into portrait phone layout.
  useEffect(() => {
    if (isWide) setMobileExpanded(false);
  }, [isWide]);

  useEffect(() => {
    const el = hudAnchorRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 80) {
        setMeasuredRect({
          top: Math.round(rect.top),
          height: Math.round(rect.height),
        });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isWide, mobileExpanded, viewport.height, viewport.width]);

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

  if (faceBox) {
    const faceCenterX = faceBox.x + faceBox.width / 2;
    const faceCenterY = faceBox.y + faceBox.height / 2;

    if (isWide) {
      const gap = 36;
      const roomRight = viewport.width - (faceBox.x + faceBox.width) - gap - 20;
      const placeRight = roomRight >= panelWidth || faceCenterX < viewport.width * 0.52;

      if (placeRight) {
        panelLeft = clamp(
          faceBox.x + faceBox.width + gap,
          20,
          viewport.width - panelWidth - 20,
        );
        reticleAnchorX = faceBox.x + faceBox.width;
        panelAnchorX = panelLeft;
      } else {
        panelLeft = clamp(
          faceBox.x - gap - panelWidth,
          20,
          viewport.width - panelWidth - 20,
        );
        reticleAnchorX = faceBox.x;
        panelAnchorX = panelLeft + panelWidth;
      }

      panelTop = clamp(
        faceCenterY - estimatedPanelHeight * 0.44,
        74,
        Math.max(74, viewport.height - estimatedPanelHeight - 98),
      );
      reticleAnchorY = clamp(faceBox.y + faceBox.height * 0.32, 80, viewport.height - 120);
      panelAnchorY = clamp(panelTop + 88, 90, viewport.height - 140);
    } else {
      // Portrait phone: keep reticle glued to face while slim panel docks cleanly above bottom dock
      panelLeft = Math.round((viewport.width - panelWidth) / 2);
      panelTop = measuredRect.top;
      reticleAnchorX = faceCenterX;
      reticleAnchorY = faceBox.y + faceBox.height;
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
        bottom: 'calc(74px + env(safe-area-inset-bottom, 0px))',
        transform: 'translateX(-50%)',
        width: `${panelWidth}px`,
      };

  // Clip portrait SVG reticle right at the HUD top edge so brackets never ghost behind the card.
  const svgClipStyle: CSSProperties | undefined = !isWide
    ? { clipPath: `inset(0 0 ${Math.max(0, viewport.height - measuredRect.top)}px 0)` }
    : undefined;

  return (
    <div className="overlay-layer" aria-live="polite">
      {/* SVG tether & face reticle */}
      <svg
        className="overlay-svg"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        style={svgClipStyle}
        aria-hidden="true"
      >
        {faceBox && (
          <g className="reticle-group">
            {/* Soft inner box */}
            <rect
              x={faceBox.x}
              y={faceBox.y}
              width={faceBox.width}
              height={faceBox.height}
              fill="rgba(92, 225, 255, 0.04)"
              stroke="rgba(92, 225, 255, 0.35)"
              strokeWidth="1"
              strokeDasharray="6 5"
            />
            {/* Crisp corner brackets */}
            <CornerBrackets x={faceBox.x} y={faceBox.y} w={faceBox.width} h={faceBox.height} />
            {/* Small lock-on readout */}
            <text
              x={faceBox.x}
              y={Math.max(58, faceBox.y - 10)}
              className="reticle-tag"
            >
              {isDemo
                ? text.demoTargetLabel
                : `TARGET ${Math.round(faceBox.confidence * 100)}%`}
            </text>

            {/* Connecting tether line (wide view or portrait with room) */}
            {(isWide || reticleAnchorY < panelAnchorY - 24) && (
              <g className="tether-group">
                <polyline
                  points={`${reticleAnchorX},${reticleAnchorY} ${tetherElbowX},${tetherElbowY} ${panelAnchorX},${panelAnchorY}`}
                  fill="none"
                  stroke="rgba(92, 225, 255, 0.72)"
                  strokeWidth="1.5"
                />
                <circle cx={reticleAnchorX} cy={reticleAnchorY} r="3.5" fill="#5ce1ff" />
                <circle cx={panelAnchorX} cy={panelAnchorY} r="3.5" fill="#5ce1ff" />
              </g>
            )}
          </g>
        )}
      </svg>

      {/* Subtle searching badge when camera is live without a detected face */}
      {isSearchingFace && !faceBox && (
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
}: {
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const len = clamp(Math.min(w, h) * 0.22, 16, 36);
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
          stroke="#5ce1ff"
          strokeWidth="2.5"
          strokeLinecap="square"
        />
      ))}
    </>
  );
}
