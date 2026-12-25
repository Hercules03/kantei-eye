import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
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
  /** Mobile portrait expandable state; ignored when compact is false. */
  expanded?: boolean;
  onToggleExpand?: () => void;
  isSaved?: boolean;
  onSaveRetainer?: () => void;
}

function rankClass(rank: Rank): string {
  if (rank === 'S') return 'rank-s';
  if (rank === 'A') return 'rank-a';
  if (rank === 'B') return 'rank-b';
  if (rank === 'C') return 'rank-c';
  return 'rank-de';
}

export function AppraisalHud({
  profile,
  locale,
  scanKey,
  compact = false,
  expanded = false,
  onToggleExpand,
  isSaved = false,
  onSaveRetainer,
}: AppraisalHudProps) {
  const overallRank = getOverallRank(profile);
  const ambLevel = getAmbitionLevel(profile.ambition.score);
  const text = UI_TEXT[locale];
  const isMini = compact && !expanded;
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const rarityClass =
    overallRank === 'S' ? 'rarity-ssr' : overallRank === 'A' ? 'rarity-sr' : '';

  // Always reset scroll position when toggling between expanded and mini modes.
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [expanded, scanKey]);

  return (
    <div className={`holo-shell ${rarityClass}`}>
      <section
        key={scanKey}
        className={`holo-panel ${compact ? 'holo-panel--compact' : ''} ${isMini ? 'holo-panel--mini' : ''} ${rarityClass} scan-enter`}
        aria-label={`${text.hudAriaPrefix} ${profile.name}`}
      >
        <div className="holo-scanline" aria-hidden="true" />
        {overallRank === 'S' && <div className="ssr-shimmer" aria-hidden="true" />}
        <div className="holo-corner holo-corner--tl" aria-hidden="true" />
        <div className="holo-corner holo-corner--br" aria-hidden="true" />

        {/* Pinned Header (tappable toggle in mobile mini mode to eliminate tall bottom button bar) */}
        <header
          className={`hud-header ${isMini ? 'hud-header--mini' : ''}`}
          onClick={isMini && onToggleExpand ? onToggleExpand : undefined}
        >
          <div className="hud-identity">
            {!isMini && (
              <div className="hud-source-row">
                <span className="hud-source-chip">{profile.sourceLabel}</span>
                {overallRank === 'S' && <span className="rarity-tag rarity-tag--ssr">APEX</span>}
                {overallRank === 'A' && <span className="rarity-tag rarity-tag--sr">PRIME</span>}
              </div>
            )}
            <h2 className="hud-name">{profile.name}</h2>
            <p className="hud-title">
              <span>{profile.titleZh}</span>
              {!isMini && <span className="hud-title-en">{profile.titleEn}</span>}
            </p>
            {profile.signals && profile.signals.length > 0 && !isMini && (
              <div className="signal-row" aria-label="Detected signals">
                {profile.signals.slice(0, 5).map((sig) => (
                  <span className="signal-chip" key={sig}>
                    {sig}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="hud-header-right">
            <div className={`overall-badge ${rankClass(overallRank)}`} title={text.overallTitle}>
              <span className="overall-label">{text.overallLabel}</span>
              <span className="overall-rank">{overallRank}</span>
            </div>
            {isMini && onToggleExpand && (
              <button
                type="button"
                className="hud-mini-toggle"
                aria-expanded={false}
                aria-label={text.hudExpand}
                title={text.hudExpand}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleExpand();
                }}
              >
                <ChevronUp size={15} />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Body (isolated so scanline/shimmer never inflate scroll height) */}
        <div className="hud-scroll-body" ref={scrollBodyRef}>
        {/* Core 4 stats: 2x2 slim grid in mobile mini mode, full stacked rows otherwise */}
        <div className={`hud-stats ${isMini ? 'hud-stats--mini' : ''}`}>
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
                    {!isMini && <span className="stat-label-en">{statLabel.en}</span>}
                  </div>
                  <div className="stat-numbers">
                    <span className="stat-cur">{current}</span>
                    <span className="stat-slash">/</span>
                    <span className="stat-max">{max}</span>
                    {!isMini && gap >= 20 && <span className="stat-gap">+{gap}</span>}
                    <span className={`stat-rank ${rankClass(maxRank)}`}>{maxRank}</span>
                  </div>
                </div>
                <div className={`bar-track ${isMini ? 'bar-track--mini' : ''}`} aria-hidden="true">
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

        {/* Legend hint in full view */}
        {!isMini && (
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
        )}

        {/* Humorous Ambition / Risk Block (slim 1-line summary in mini mode) */}
        <div className={`ambition-box ambition--${ambLevel} ${isMini ? 'ambition-box--mini' : ''}`}>
          <div className="ambition-top">
            <div className="ambition-title">
              {ambLevel === 'low' ? (
                <ShieldCheck size={13} strokeWidth={2.2} />
              ) : (
                <AlertTriangle size={13} strokeWidth={2.2} />
              )}
              <span>{isMini ? text.presetAmbPrefix : text.ambitionLabel}</span>
            </div>
            <div className="ambition-meta">
              <span className="ambition-score">{profile.ambition.score}%</span>
              <span className="ambition-badge">{profile.ambition.badgeLabelZh}</span>
            </div>
          </div>
          {!isMini && (
            <>
              <div className="ambition-bar-track" aria-hidden="true">
                <div
                  className="ambition-bar-fill"
                  style={{ width: `${profile.ambition.score}%` }}
                />
              </div>
              <p className="ambition-quote">{profile.ambition.tagline}</p>
            </>
          )}
        </div>

        {/* Full Aptitudes + Rare Trait (shown on desktop or expanded mobile) */}
        {!isMini && (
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
              <p className="trait-desc">{profile.rareTrait.description}</p>
            </div>

            {profile.actionPlan && profile.actionPlan.length > 0 && (
              <div className="action-plan-box">
                <div className="action-plan-title">{text.actionPlanTitle}</div>
                <ul className="action-plan-list">
                  {profile.actionPlan.slice(0, 3).map((item, idx) => (
                    <li key={`${idx}-${item.slice(0, 12)}`}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {onSaveRetainer && (
              <button
                type="button"
                className={`hud-save-btn ${isSaved ? 'is-saved' : ''}`}
                onClick={onSaveRetainer}
              >
                {isSaved ? <BookmarkCheck size={14} /> : <BookmarkPlus size={14} />}
                <span>{isSaved ? text.rosterSavedBtn : text.rosterSaveBtn}</span>
              </button>
            )}
          </div>
        )}
        </div>

        {/* Pinned Mobile Portrait Collapse toggle (only rendered when expanded; mini uses header chevron) */}
        {compact && expanded && onToggleExpand && (
          <button
            type="button"
            className="hud-expand-btn"
            aria-expanded={true}
            onClick={onToggleExpand}
          >
            <ChevronDown size={14} />
            <span>{text.hudCollapse}</span>
          </button>
        )}
      </section>
    </div>
  );
}
