import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

export interface TrajectoryPoints {
  now: number;
  m6: number;
  m12: number;
  m18: number;
  m24: number;
  baseline24: number;
}

/**
 * Deterministic 0m -> 24m upside curve derived strictly from profile current vs max vectors.
 */
export function computeTrajectory(profile: AppraisalProfile): TrajectoryPoints {
  const keys = ['leadership', 'valor', 'intellect', 'politics'] as const;
  const avgCur = keys.reduce((s, k) => s + profile.stats[k].current, 0) / 4;
  const avgMax = keys.reduce((s, k) => s + profile.stats[k].max, 0) / 4;
  const gap = Math.max(0, avgMax - avgCur);

  // Organic compounding curve assuming focused execution closes ~86% of latent gap by 24m.
  const now = Math.round(avgCur);
  const m6 = Math.round(avgCur + gap * 0.28);
  const m12 = Math.round(avgCur + gap * 0.54);
  const m18 = Math.round(avgCur + gap * 0.73);
  const m24 = Math.round(avgCur + gap * 0.86);
  // Passive / uncoached baseline closes ~24% of gap by 24m.
  const baseline24 = Math.round(avgCur + gap * 0.24);

  return { now, m6, m12, m18, m24, baseline24 };
}

interface TrajectoryChartProps {
  profile: AppraisalProfile;
  locale: Locale;
}

export function TrajectoryChart({ profile, locale }: TrajectoryChartProps) {
  const text = UI_TEXT[locale];
  const pts = computeTrajectory(profile);
  const delta12 = pts.m12 - pts.now;
  const delta24 = pts.m24 - pts.now;

  const w = 280;
  const h = 76;
  const padL = 10;
  const padR = 12;
  const padT = 16;
  const padB = 18;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const minVal = Math.max(20, pts.now - 10);
  const maxVal = Math.min(100, Math.max(pts.m24 + 8, pts.now + 20));
  const yOf = (val: number) =>
    padT + innerH - ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / Math.max(1, maxVal - minVal)) * innerH;
  const xOf = (t: number) => padL + t * innerW;

  const x0 = xOf(0);
  const x6 = xOf(0.25);
  const x12 = xOf(0.5);
  const x18 = xOf(0.75);
  const x24 = xOf(1);

  const y0 = yOf(pts.now);
  const y6 = yOf(pts.m6);
  const y12 = yOf(pts.m12);
  const y18 = yOf(pts.m18);
  const y24 = yOf(pts.m24);
  const yBaseEnd = yOf(pts.baseline24);

  const curvePath = `M ${x0} ${y0} C ${x6} ${y6}, ${x6} ${y6}, ${x12} ${y12} S ${x18} ${y18}, ${x24} ${y24}`;
  const areaPath = `${curvePath} L ${x24} ${padT + innerH} L ${x0} ${padT + innerH} Z`;
  const gradId = `traj-grad-${profile.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;

  return (
    <div className="traj-box">
      <div className="traj-head">
        <span className="traj-title">{text.trajectoryTitle}</span>
        <span className="traj-deltas">
          <span className="traj-chip">12M +{delta12}</span>
          <span className="traj-chip traj-chip--gold">24M +{delta24}</span>
        </span>
      </div>
      <svg
        className="traj-svg"
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`${text.trajectoryTitle}: NOW ${pts.now}, 12M ${pts.m12}, 24M ${pts.m24}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(92, 225, 255, 0.34)" />
            <stop offset="100%" stopColor="rgba(92, 225, 255, 0.02)" />
          </linearGradient>
        </defs>

        {/* Horizontal guide hairlines */}
        <line x1={padL} y1={padT} x2={w - padR} y2={padT} stroke="rgba(92,225,255,0.12)" strokeWidth="0.8" />
        <line x1={padL} y1={padT + innerH} x2={w - padR} y2={padT + innerH} stroke="rgba(92,225,255,0.2)" strokeWidth="0.8" />

        {/* Baseline stagnant slope */}
        <line
          x1={x0}
          y1={y0}
          x2={x24}
          y2={yBaseEnd}
          stroke="rgba(148, 197, 238, 0.42)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />

        {/* Upside shaded area + glowing curve */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={curvePath} fill="none" stroke="#5ce1ff" strokeWidth="1.8" strokeLinecap="round" />

        {/* Nodes: NOW, 12M, 24M */}
        <circle cx={x0} cy={y0} r="2.8" fill="#e6f9ff" />
        <circle cx={x12} cy={y12} r="2.8" fill="#5ce1ff" />
        <circle cx={x24} cy={y24} r="3.2" fill="#f6c967" />

        {/* Value labels */}
        <text x={x0} y={Math.max(10, y0 - 6)} className="traj-val">{pts.now}</text>
        <text x={x12} y={Math.max(10, y12 - 6)} textAnchor="middle" className="traj-val traj-val--cyan">{pts.m12}</text>
        <text x={x24} y={Math.max(10, y24 - 6)} textAnchor="end" className="traj-val traj-val--gold">{pts.m24}</text>

        {/* X axis */}
        <text x={x0} y={h - 4} className="traj-axis">NOW</text>
        <text x={x12} y={h - 4} textAnchor="middle" className="traj-axis">12M</text>
        <text x={x24} y={h - 4} textAnchor="end" className="traj-axis">24M</text>
      </svg>
    </div>
  );
}
