import { AlertTriangle, Sparkles, ShieldCheck } from 'lucide-react';
import {
  getAmbitionLevel,
  getOverallRank,
  getRank,
} from '../data/providers';
import { STAT_META, type AppraisalProfile, type Rank } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface AppraisalHudProps {
  profile: AppraisalProfile;
  locale: Locale;
  /** Changing this key restarts the crisp lock-on bar sweep animation. */
  scanKey: string;
  compact?: boolean;
}

function rankClass(rank: Rank): string {
  if (rank === 'S') return 'rank-s';
  if (rank === 'A') return 'rank-a';
  if (rank === 'B') return 'rank-b';
  if (rank === 'C') return 'rank-c';
  return 'rank-de';
}

export function AppraisalHud({ profile, locale, scanKey, compact = false }: AppraisalHudProps) {
  const overallRank = getOverallRank(profile);
  const ambLevel = getAmbitionLevel(profile.ambition.score);
  const text = UI_TEXT[locale];

  return (
    <div className="holo-shell">
      <section
        key={scanKey}
        className={`holo-panel ${compact ? 'holo-panel--compact' : ''} scan-enter`}
        aria-label={`${text.hudAriaPrefix} ${profile.name}`}
      >
        <div className="holo-scanline" aria-hidden="true" />
        <div className="holo-corner holo-corner--tl" aria-hidden="true" />
        <div className="holo-corner holo-corner--br" aria-hidden="true" />

        {/* Header */}
        <header className="hud-header">
          <div className="hud-identity">
            <div className="hud-source-row">
              <span className="hud-source-chip">{profile.sourceLabel}</span>
            </div>
            <h2 className="hud-name">{profile.name}</h2>
            <p className="hud-title">
              <span>{profile.titleZh}</span>
              <span className="hud-title-en">{profile.titleEn}</span>
            </p>
            {profile.signals && profile.signals.length > 0 && !compact && (
              <div className="signal-row" aria-label="Detected signals">
                {profile.signals.slice(0, 5).map((sig) => (
                  <span className="signal-chip" key={sig}>
                    {sig}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className={`overall-badge ${rankClass(overallRank)}`} title={text.overallTitle}>
            <span className="overall-label">{text.overallLabel}</span>
            <span className="overall-rank">{overallRank}</span>
          </div>
        </header>

        {/* Core 4 stats with dual-layer Current vs Max Potential bars */}
        <div className="hud-stats">
          {STAT_META.map(({ key }, idx) => {
            const { current, max } = profile.stats[key];
            const maxRank = getRank(max);
            const gap = max - current;
            const statLabel = text.statLabels[key];
            return (
              <div className="stat-row" key={key}>
                <div className="stat-top">
                  <div className="stat-label">
                    <span className="stat-label-zh">{statLabel.main}</span>
                    <span className="stat-label-en">{statLabel.en}</span>
                  </div>
                  <div className="stat-numbers">
                    <span className="stat-cur">{current}</span>
                    <span className="stat-slash">/</span>
                    <span className="stat-max">{max}</span>
                    {gap >= 20 && <span className="stat-gap">+{gap}</span>}
                    <span className={`stat-rank ${rankClass(maxRank)}`}>{maxRank}</span>
                  </div>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <div
                    className="bar-potential"
                    style={{
                      width: `${max}%`,
                      animationDelay: `${80 + idx * 55}ms`,
                    }}
                  />
                  <div
                    className="bar-current"
                    style={{
                      width: `${current}%`,
                      animationDelay: `${140 + idx * 55}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend hint so first-time viewers immediately get the dual bar */}
        <div className="bar-legend" aria-hidden="true">
          <span className="legend-item">
            <i className="legend-swatch legend-swatch--cur" />
            {text.legendCurrent}
          </span>
          <span className="legend-item">
            <i className="legend-swatch legend-swatch--max" />
            {text.legendPotential}
          </span>
        </div>

        {/* Humorous Ambition / Risk Block */}
        <div className={`ambition-box ambition--${ambLevel}`}>
          <div className="ambition-top">
            <div className="ambition-title">
              {ambLevel === 'low' ? (
                <ShieldCheck size={14} strokeWidth={2.2} />
              ) : (
                <AlertTriangle size={14} strokeWidth={2.2} />
              )}
              <span>{text.ambitionLabel}</span>
            </div>
            <div className="ambition-meta">
              <span className="ambition-score">{profile.ambition.score}%</span>
              <span className="ambition-badge">{profile.ambition.badgeLabelZh}</span>
            </div>
          </div>
          <div className="ambition-bar-track" aria-hidden="true">
            <div
              className="ambition-bar-fill"
              style={{ width: `${profile.ambition.score}%` }}
            />
          </div>
          <p className="ambition-quote">{profile.ambition.tagline}</p>
        </div>

        {/* Aptitudes + Rare Trait */}
        <div className="hud-footer">
          <div className="aptitude-grid" aria-label={text.aptitudeAria}>
            {profile.aptitudes.map((apt) => (
              <div className="apt-cell" key={apt.key}>
                <span className="apt-label">
                  {apt.labelZh}
                  <small>{apt.labelEn}</small>
                </span>
                <span className={`apt-rank ${rankClass(apt.rank)}`}>{apt.rank}</span>
              </div>
            ))}
          </div>

          <div className="trait-strip">
            <div className="trait-head">
              <Sparkles size={13} strokeWidth={2.2} className="trait-icon" />
              <span className="trait-name">
                {profile.rareTrait.nameZh}
                <small>{profile.rareTrait.nameEn}</small>
              </span>
              <span className={`trait-tier ${rankClass(profile.rareTrait.tier)}`}>
                {profile.rareTrait.tier}
              </span>
            </div>
            {!compact && <p className="trait-desc">{profile.rareTrait.description}</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
