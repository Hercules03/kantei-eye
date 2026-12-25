import type { TeamCoverageSummary } from '../data/roster';
import { STAT_META } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface TeamRadarProps {
  coverage: TeamCoverageSummary;
  locale: Locale;
}

/**
 * Lightweight pure-SVG 4-axis Radar chart comparing Team Peak vs Team Average.
 */
export function TeamRadar({ coverage, locale }: TeamRadarProps) {
  const ui = UI_TEXT[locale];
  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 68;

  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]; // Top, Right, Bottom, Left
  const toPoint = (value: number, angle: number) => {
    const r = (Math.max(0, Math.min(100, value)) / 100) * maxR;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
  };

  const toPolygon = (values: number[]) =>
    values.map((v, i) => toPoint(v, angles[i]).join(',')).join(' ');

  const peakVals = STAT_META.map(({ key }) => coverage.peaks[key]);
  const avgVals = STAT_META.map(({ key }) => coverage.avgs[key]);

  return (
    <div className="radar-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Team skill radar">
        {[0.33, 0.66, 1].map((f) => (
          <polygon
            key={f}
            points={toPolygon([f * 100, f * 100, f * 100, f * 100])}
            fill="none"
            stroke="rgba(92, 225, 255, 0.2)"
            strokeWidth="1"
          />
        ))}
        {angles.map((a) => {
          const [x, y] = toPoint(100, a);
          return (
            <line
              key={a}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(92, 225, 255, 0.22)"
              strokeWidth="1"
            />
          );
        })}

        {/* Team Peak polygon */}
        <polygon
          points={toPolygon(peakVals)}
          fill="rgba(92, 225, 255, 0.16)"
          stroke="#5ce1ff"
          strokeWidth="2"
        />
        {/* Team Average polygon */}
        <polygon
          points={toPolygon(avgVals)}
          fill="rgba(246, 201, 103, 0.18)"
          stroke="#f6c967"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {STAT_META.map(({ key }, i) => {
          const [lx, ly] = toPoint(124, angles[i]);
          const isWeak = coverage.weakestKey === key;
          return (
            <text
              key={key}
              x={lx}
              y={ly + 4}
              textAnchor="middle"
              className={`radar-label ${isWeak ? 'is-weak' : ''}`}
            >
              {ui.statLabels[key].main} {coverage.peaks[key]}
            </text>
          );
        })}
      </svg>
      <div className="radar-legend">
        <span>
          <i className="radar-swatch radar-swatch--peak" />
          Peak
        </span>
        <span>
          <i className="radar-swatch radar-swatch--avg" />
          Avg
        </span>
      </div>
    </div>
  );
}
