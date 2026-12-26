import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Database,
  Mic,
  MicOff,
  Radio,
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
import type { LiveOpticsSnapshot } from '../lib/liveOptics';
import type { DailyOpticsEntry } from '../lib/opticsHistory';
import type { VoiceCoachMetrics } from '../lib/voiceCoach';
import { TrajectoryChart } from './TrajectoryChart';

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
  /** When true, displays real-time measured camera optics instead of synthetic/profile stats. */
  opticsMode?: boolean;
  liveOptics?: LiveOpticsSnapshot | null;
  onBindData?: () => void;
  voiceCoachActive?: boolean;
  voiceCoach?: VoiceCoachMetrics | null;
  onToggleVoiceCoach?: () => void;
  opticsHistory?: DailyOpticsEntry[];
}

function CyberLedRing({ status }: { status: 'cyan' | 'amber' | 'crimson' }) {
  return (
    <svg
      className={`rk-led rk-led--${status}`}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="16 6 8 6"
        strokeLinecap="round"
        className="rk-led-outer"
      />
      <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

function OpticsHistorySparkline({ entries }: { entries: DailyOpticsEntry[] }) {
  const w = 280;
  const h = 44;
  const padX = 6;
  const padY = 6;
  const pointsOf = (key: 'gaze' | 'stability' | 'lighting') => {
    if (entries.length === 1) {
      const y = padY + (1 - entries[0][key] / 100) * (h - padY * 2);
      return `${padX},${y} ${w - padX},${y}`;
    }
    return entries
      .map((e, i) => {
        const x = padX + (i / (entries.length - 1)) * (w - padX * 2);
        const y = padY + (1 - e[key] / 100) * (h - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <svg className="traj-svg" viewBox={`0 0 ${w} ${h}`} aria-label="Optical telemetry history">
      <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="rgba(92,225,255,0.16)" strokeWidth="0.8" />
      <polyline points={pointsOf('lighting')} fill="none" stroke="#f6c967" strokeWidth="1.4" strokeLinecap="round" />
      <polyline points={pointsOf('stability')} fill="none" stroke="#5ce1ff" strokeWidth="1.5" strokeLinecap="round" />
      <polyline points={pointsOf('gaze')} fill="none" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function rankClass(rank: Rank): string {
  if (rank === 'S') return 'rank-s';
  if (rank === 'A') return 'rank-a';
  if (rank === 'B') return 'rank-b';
  if (rank === 'C') return 'rank-c';
  return 'rank-de';
}

function opticsBarColor(val: number): string {
  if (val >= 80) return 'is-opt-good';
  if (val >= 58) return 'is-opt-mid';
  return 'is-opt-warn';
}

function bandStyle(delayMs: number, durMs = 240): CSSProperties {
  return {
    '--band-delay': `${delayMs}ms`,
    '--band-dur': `${durMs}ms`,
  } as CSSProperties;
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
  opticsMode = false,
  liveOptics = null,
  onBindData,
  voiceCoachActive = false,
  voiceCoach = null,
  onToggleVoiceCoach,
  opticsHistory = [],
}: AppraisalHudProps) {
  const overallRank = getOverallRank(profile);
  const ambLevel = getAmbitionLevel(profile.ambition.score);
  const text = UI_TEXT[locale];
  const isMini = compact && !expanded;
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const [fastExpandKey, setFastExpandKey] = useState<string | null>(null);
  const showDemoTag = !opticsMode && (profile.source === 'preset' || profile.source === 'random');
  const revealKey = `${scanKey}-${opticsMode ? 'opt' : 'prof'}`;
  const isManualExpand = compact && expanded && fastExpandKey === revealKey;
  const statDelays = isMini ? [480, 620, 850, 985] : [480, 700, 905, 1095];
  const tailBase = isManualExpand ? 45 : 1470;
  const tailStep = isManualExpand ? 145 : 170;

  const handleToggleExpand = () => {
    if (!expanded) setFastExpandKey(revealKey);
    else setFastExpandKey(null);
    onToggleExpand?.();
  };

  const rarityClass = opticsMode
    ? 'is-optics-mode'
    : overallRank === 'S'
      ? 'rarity-ssr'
      : overallRank === 'A'
        ? 'rarity-sr'
        : '';

  // Always reset scroll position when toggling between expanded and mini modes.
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [expanded, scanKey, opticsMode]);

  if (opticsMode) {
    const o = liveOptics;
    const opticsRows: Array<{ key: string; label: string; en: string; val: number }> = [
      { key: 'gaze', label: text.opticsLabels.gaze, en: 'GAZE', val: o?.gaze ?? 0 },
      { key: 'stability', label: text.opticsLabels.stability, en: 'STAB', val: o?.stability ?? 0 },
      { key: 'lighting', label: text.opticsLabels.lighting, en: 'LIGHT', val: o?.lighting ?? 0 },
      { key: 'expression', label: text.opticsLabels.expression, en: 'EXPR', val: o?.expression ?? 0 },
    ];
    const framingLabel = o ? text.opticsFraming[o.framing] : text.opticsWaiting;
    const exprLabel = o ? text.opticsExprStates[o.exprState] : '--';
    const isWarnFrame = o ? o.framing !== 'centered' : false;
    const avgScore = o ? Math.round((o.gaze + o.stability + o.lighting) / 3) : 0;

    return (
      <div className="holo-shell is-optics-mode">
        <section
          key={revealKey}
          className={`holo-panel ${compact ? 'holo-panel--compact' : ''} ${isMini ? 'holo-panel--mini' : ''} is-optics-mode scan-enter`}
          aria-label={text.opticsTitle}
        >
          <div className="hud-decode-tag" aria-hidden="true">
            <span className="hud-decode-prefix">▸</span>
            <span>OPTICS SYNC // STREAMING</span>
            <span className="hud-decode-cursor" />
          </div>
          <div className="hud-scan-beam-track" aria-hidden="true">
            <div className="hud-scan-beam" />
          </div>

          <header
            className={`hud-header hud-band ${isMini ? 'hud-header--mini' : ''}`}
            style={bandStyle(110, 380)}
            onClick={isMini && onToggleExpand ? handleToggleExpand : undefined}
          >
            <div className="hud-identity-row">
              <CyberLedRing status={isWarnFrame ? 'amber' : 'cyan'} />
              <div className="hud-identity">
                {!isMini && (
                  <div className="hud-source-row">
                    <span className="hud-source-chip hud-source-chip--live">
                      <Radio size={11} />
                      {text.opticsChip}
                    </span>
                  </div>
                )}
                <h2 className="hud-name">{isMini ? text.opticsChip.replace('OPTICS · ', '') : text.opticsTitle}</h2>
                <p className="hud-title">
                  <span>{o ? `${framingLabel} · ${exprLabel}` : text.opticsWaiting}</span>
                </p>
              </div>
            </div>
            <div className="hud-header-right">
              <div className="overall-badge optics-badge" title="Live Optical Quality">
                <span className="overall-label">LIVE</span>
                <span className="overall-rank">{o ? avgScore : '--'}</span>
              </div>
              {isMini && onToggleExpand && (
                <button
                  type="button"
                  className="hud-mini-toggle"
                  aria-expanded={false}
                  aria-label={text.hudExpand}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleExpand();
                  }}
                >
                  <ChevronUp size={15} />
                </button>
              )}
            </div>
          </header>
          <div className="hud-header-rule" aria-hidden="true" />

          <div className="hud-scroll-body" ref={scrollBodyRef}>
            <div className={`hud-stats ${isMini ? 'hud-stats--mini' : ''}`}>
              {opticsRows.map((row, idx) => (
                <div className="stat-row hud-band" key={row.key} style={bandStyle(statDelays[idx], 340)}>
                  <div className="stat-top">
                    <div className="stat-label">
                      <span className="stat-label-zh">{row.label}</span>
                      {!isMini && <span className="stat-label-en">{row.en}</span>}
                    </div>
                    <div className="stat-numbers">
                      <span className={`stat-cur ${o ? opticsBarColor(row.val) : ''}`}>
                        {o ? row.val : '--'}
                      </span>
                    </div>
                  </div>
                  <div className={`bar-track ${isMini ? 'bar-track--mini' : ''}`} aria-hidden="true">
                    <div
                      className={`bar-optics ${o ? opticsBarColor(row.val) : ''}`}
                      style={{
                        width: `${o ? row.val : 0}%`,
                        animationDelay: `${statDelays[idx] + 115}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              className={`ambition-box optics-strip hud-band ${isWarnFrame ? 'is-warn' : 'is-ok'} ${isMini ? 'ambition-box--mini' : ''}`}
              style={bandStyle(isMini ? 1190 : 1280, 340)}
            >
              <div className="ambition-top">
                <div className="ambition-title">
                  <span>{o ? `${exprLabel} · ${o.blinksPerMin}/m` : 'OPTICS'}</span>
                </div>
                <div className="ambition-meta">
                  {o && (
                    <span className="optics-luma">Y{o.luma} · ~{o.pose.distanceM.toFixed(2)}m</span>
                  )}
                  <span className="ambition-badge">{framingLabel}</span>
                </div>
              </div>
              {!isMini && <p className="ambition-quote">{text.opticsNotice}</p>}
            </div>

            {!isMini && onToggleVoiceCoach && (
              <div className="coach-box hud-band" style={bandStyle(tailBase, 320)}>
                <div className="coach-head">
                  <span className="coach-title">{text.coachTitle}</span>
                  <button
                    type="button"
                    className={`coach-toggle ${voiceCoachActive ? 'is-on' : ''}`}
                    onClick={onToggleVoiceCoach}
                  >
                    {voiceCoachActive ? <MicOff size={12} /> : <Mic size={12} />}
                    <span>{voiceCoachActive ? text.coachStop : text.coachStart}</span>
                  </button>
                </div>
                {voiceCoach && (
                  <>
                    <div className="coach-metrics">
                      <div className="coach-metric">
                        <strong>{voiceCoach.wpm}</strong>
                        <span>WPM · {text.coachPaceLabels[voiceCoach.pace]}</span>
                      </div>
                      <div className="coach-metric">
                        <strong>{voiceCoach.fillers}</strong>
                        <span>FILLERS</span>
                      </div>
                      <div className="coach-metric">
                        <strong>{voiceCoach.speakingPct}%</strong>
                        <span>TALK / {voiceCoach.elapsedSec}s</span>
                      </div>
                    </div>
                    {voiceCoach.lastSnippet && (
                      <p className="coach-snippet">“{voiceCoach.lastSnippet}”</p>
                    )}
                  </>
                )}
              </div>
            )}

            {!isMini && opticsHistory.length > 0 && (
              <div className="history-box hud-band" style={bandStyle(tailBase + tailStep, 320)}>
                <div className="coach-head">
                  <span className="coach-title">{text.historyTitle}</span>
                  <span className="optics-luma">
                    {text.historyDays(opticsHistory.length)}
                  </span>
                </div>
                <OpticsHistorySparkline entries={opticsHistory} />
                <div className="radar-legend">
                  <span><i className="hist-swatch hist-swatch--gaze" />GAZE</span>
                  <span><i className="hist-swatch hist-swatch--stab" />STAB</span>
                  <span><i className="hist-swatch hist-swatch--light" />LIGHT</span>
                </div>
              </div>
            )}

            {!isMini && onBindData && (
              <button
                type="button"
                className="optics-bind-btn hud-band"
                style={bandStyle(tailBase + tailStep * 2, 290)}
                onClick={onBindData}
              >
                <Database size={14} />
                <span>{text.opticsBindBtn}</span>
              </button>
            )}
          </div>

          {compact && expanded && onToggleExpand && (
            <button
              type="button"
              className="hud-expand-btn"
              aria-expanded={true}
              onClick={handleToggleExpand}
            >
              <ChevronDown size={14} />
              <span>{text.hudCollapse}</span>
            </button>
          )}
        </section>
      </div>
    );
  }

  const ledStatus: 'cyan' | 'amber' | 'crimson' =
    ambLevel === 'critical' ? 'crimson' : ambLevel === 'high' ? 'amber' : 'cyan';

  return (
    <div className={`holo-shell ${rarityClass} ${ambLevel === 'critical' ? 'is-deviant' : ''}`}>
      <section
        key={revealKey}
        className={`holo-panel ${compact ? 'holo-panel--compact' : ''} ${isMini ? 'holo-panel--mini' : ''} ${rarityClass} ${ambLevel === 'critical' ? 'is-deviant' : ''} scan-enter`}
        aria-label={`${text.hudAriaPrefix} ${profile.name}`}
      >
        <div className="hud-decode-tag" aria-hidden="true">
          <span className="hud-decode-prefix">▸</span>
          <span>DECRYPTING DOSSIER // STREAM</span>
          <span className="hud-decode-cursor" />
        </div>
        <div className="hud-scan-beam-track" aria-hidden="true">
          <div className="hud-scan-beam" />
        </div>

        {/* Pinned Header (tappable toggle in mobile mini mode to eliminate tall bottom button bar) */}
        <header
          className={`hud-header hud-band ${isMini ? 'hud-header--mini' : ''}`}
          style={bandStyle(110, 380)}
          onClick={isMini && onToggleExpand ? handleToggleExpand : undefined}
        >
          <div className="hud-identity-row">
            <CyberLedRing status={ledStatus} />
            <div className="hud-identity">
              {!isMini && (
                <div className="hud-source-row">
                  <span className="hud-source-chip">{profile.sourceLabel}</span>
                  {showDemoTag && <span className="rarity-tag rarity-tag--demo">{text.opticsDemoTag}</span>}
                  {!showDemoTag && overallRank === 'S' && <span className="rarity-tag rarity-tag--ssr">APEX</span>}
                  {!showDemoTag && overallRank === 'A' && <span className="rarity-tag rarity-tag--sr">PRIME</span>}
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
                  handleToggleExpand();
                }}
              >
                <ChevronUp size={15} />
              </button>
            )}
          </div>
        </header>
        <div className="hud-header-rule" aria-hidden="true" />

        {/* Scrollable Content Body (isolated so scan beam never inflates scroll height) */}
        <div className="hud-scroll-body" ref={scrollBodyRef}>
        {/* Core 4 stats: 2x2 slim grid in mobile mini mode, full stacked rows otherwise */}
        <div className={`hud-stats ${isMini ? 'hud-stats--mini' : ''}`}>
          {STAT_META.map(({ key }, idx) => {
            const { current, max } = profile.stats[key];
            const maxRank = getRank(max);
            const gap = max - current;
            const statLabel = text.statLabels[key];
            const delay = statDelays[idx];
            return (
              <div className="stat-row hud-band" key={key} style={bandStyle(delay, 340)}>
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
                      animationDelay: `${delay + 100}ms`,
                    }}
                  />
                  <div
                    className="bar-current"
                    style={{
                      width: `${current}%`,
                      animationDelay: `${delay + 190}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend hint in full view */}
        {!isMini && (
          <div className="bar-legend hud-band" style={bandStyle(isManualExpand ? 25 : 1210, 260)} aria-hidden="true">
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
        <div
          className={`ambition-box hud-band ambition--${ambLevel} ${isMini ? 'ambition-box--mini' : ''}`}
          style={bandStyle(isMini ? 1190 : 1280, 340)}
        >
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
                  style={{
                    width: `${profile.ambition.score}%`,
                    animationDelay: `${isManualExpand ? 80 : 1380}ms`,
                  }}
                />
              </div>
              <p className="ambition-quote">{profile.ambition.tagline}</p>
            </>
          )}
        </div>

        {/* Full Aptitudes + Rare Trait (shown on desktop or expanded mobile) */}
        {!isMini && (
          <div className="hud-footer">
            <div className="aptitude-grid hud-band" style={bandStyle(tailBase, 320)} aria-label={text.aptitudeAria}>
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

            <div className="trait-strip hud-band" style={bandStyle(tailBase + tailStep, 320)}>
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

            <div className="hud-band" style={bandStyle(tailBase + tailStep * 2 - 15, 320)}>
              <TrajectoryChart profile={profile} locale={locale} />
            </div>

            {profile.actionPlan && profile.actionPlan.length > 0 && (
              <div className="action-plan-box hud-band" style={bandStyle(tailBase + tailStep * 3 - 40, 300)}>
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
                className={`hud-save-btn hud-band ${isSaved ? 'is-saved' : ''}`}
                style={bandStyle(tailBase + tailStep * 4 - 85, 280)}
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
            onClick={handleToggleExpand}
          >
            <ChevronDown size={14} />
            <span>{text.hudCollapse}</span>
          </button>
        )}
      </section>
    </div>
  );
}
