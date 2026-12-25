import { useRef, useState } from 'react';
import {
  X,
  Users,
  BookmarkCheck,
  GitCompareArrows,
  Trash2,
  ClipboardList,
  Upload,
  Copy,
  Check,
} from 'lucide-react';
import {
  buildScorecardMarkdown,
  buildScorecardProfile,
  parseTeamCsv,
} from '../data/careerTools';
import { getOverallRank } from '../data/providers';
import { analyzeRoster, compareDuo } from '../data/roster';
import { STAT_META, type AppraisalProfile, type StatKey } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import { TeamRadar } from './TeamRadar';

type RosterTab = 'presets' | 'saved' | 'duo' | 'scorecard';

interface RosterModalProps {
  presets: AppraisalProfile[];
  roster: AppraisalProfile[];
  activeId: string;
  locale: Locale;
  onClose: () => void;
  onSelect: (profile: AppraisalProfile) => void;
  onDeleteRetainer: (id: string) => void;
  onBatchImport: (profiles: AppraisalProfile[]) => void;
  onSaveProfile: (profile: AppraisalProfile) => void;
}

export function RosterModal({
  presets,
  roster,
  activeId,
  locale,
  onClose,
  onSelect,
  onDeleteRetainer,
  onBatchImport,
  onSaveProfile,
}: RosterModalProps) {
  const ui = UI_TEXT[locale];
  const [tab, setTab] = useState<RosterTab>(roster.length > 0 ? 'saved' : 'presets');
  const pool = [...roster, ...presets.filter((p) => !roster.some((r) => r.id === p.id))];
  const [duoAId, setDuoAId] = useState<string>(pool[0]?.id ?? '');
  const [duoBId, setDuoBId] = useState<string>(pool[1]?.id ?? pool[0]?.id ?? '');
  const [csvError, setCsvError] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Scorecard state
  const [scName, setScName] = useState('');
  const [scRole, setScRole] = useState('');
  const [scRatings, setScRatings] = useState<Record<StatKey, number>>({
    leadership: 3,
    valor: 3,
    intellect: 3,
    politics: 3,
  });
  const [scAmb, setScAmb] = useState(3);
  const [scNotes, setScNotes] = useState('');
  const [scCopied, setScCopied] = useState(false);

  const coverage = analyzeRoster(roster, locale);
  const duoA = pool.find((p) => p.id === duoAId) ?? pool[0];
  const duoB = pool.find((p) => p.id === duoBId) ?? pool[1] ?? pool[0];
  const duoReport = duoA && duoB && duoA.id !== duoB.id ? compareDuo(duoA, duoB, locale) : null;

  const handleCsvFile = async (file: File) => {
    setCsvError(null);
    const raw = await file.text();
    const res = parseTeamCsv(raw, locale);
    if (res.error || !res.profiles.length) {
      setCsvError(res.error ?? ui.csvErrorFormat);
      return;
    }
    onBatchImport(res.profiles);
  };

  const handleCopyScorecard = async () => {
    const profile = buildScorecardProfile(
      { name: scName, role: scRole, ratings: scRatings, ambitionRating: scAmb, notes: scNotes },
      locale,
    );
    try {
      await navigator.clipboard.writeText(buildScorecardMarkdown(profile, scNotes, locale));
      setScCopied(true);
      setTimeout(() => setScCopied(false), 1500);
    } catch {
      // Ignore clipboard failures cleanly.
    }
  };

  const handleSaveScorecard = () => {
    const profile = buildScorecardProfile(
      { name: scName, role: scRole, ratings: scRatings, ambitionRating: scAmb, notes: scNotes },
      locale,
    );
    onSaveProfile(profile);
    onSelect(profile);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.dockPresets}>
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{ui.presetEyebrow}</span>
            <h3 className="modal-title">
              {tab === 'presets'
                ? ui.presetTitle
                : tab === 'saved'
                  ? `${ui.rosterTabSaved} (${roster.length})`
                  : tab === 'duo'
                    ? ui.rosterTabDuo
                    : ui.rosterTabScorecard}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={ui.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="tab-row tab-row--scroll" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'presets'}
            className={`tab-btn ${tab === 'presets' ? 'is-active' : ''}`}
            onClick={() => setTab('presets')}
          >
            <Users size={13} />
            <span>{ui.rosterTabPresets}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'saved'}
            className={`tab-btn ${tab === 'saved' ? 'is-active' : ''}`}
            onClick={() => setTab('saved')}
          >
            <BookmarkCheck size={13} />
            <span>
              {ui.rosterTabSaved} ({roster.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'duo'}
            className={`tab-btn ${tab === 'duo' ? 'is-active' : ''}`}
            onClick={() => setTab('duo')}
          >
            <GitCompareArrows size={13} />
            <span>{ui.rosterTabDuo}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scorecard'}
            className={`tab-btn ${tab === 'scorecard' ? 'is-active' : ''}`}
            onClick={() => setTab('scorecard')}
          >
            <ClipboardList size={13} />
            <span>{ui.rosterTabScorecard}</span>
          </button>
        </div>

        <div className="modal-body preset-list">
          {tab === 'presets' &&
            presets.map((item) => {
              const overall = getOverallRank(item);
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`preset-row ${active ? 'is-active' : ''}`}
                  onClick={() => onSelect(item)}
                >
                  <div className="preset-info">
                    <div className="preset-name-line">
                      <span className="preset-name">{item.name}</span>
                      <span className="preset-title">{item.titleZh}</span>
                    </div>
                    <p className="preset-quote">{item.ambition.tagline}</p>
                  </div>
                  <div className="preset-side">
                    <span className={`stat-rank rank-${overall.toLowerCase()}`}>{overall}</span>
                    <span className="preset-amb">
                      {ui.presetAmbPrefix} {item.ambition.score}%
                    </span>
                  </div>
                </button>
              );
            })}

          {tab === 'saved' && (
            <>
              <div className="roster-toolbar">
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleCsvFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => csvInputRef.current?.click()}
                >
                  <Upload size={14} />
                  {ui.csvImportBtn}
                </button>
              </div>
              {csvError && <p className="form-error">{csvError}</p>}

              {coverage && (
                <div className="coverage-box">
                  <TeamRadar coverage={coverage} locale={locale} />
                  <p className="coverage-callout">
                    {coverage.callout} ({ui.rosterTeamAvgAmb} {coverage.avgAmbition}%)
                  </p>
                </div>
              )}

              {roster.length === 0 ? (
                <p className="field-hint roster-empty">{ui.rosterEmpty}</p>
              ) : (
                roster.map((item) => {
                  const overall = getOverallRank(item);
                  const active = item.id === activeId;
                  return (
                    <div className={`preset-row preset-row--saved ${active ? 'is-active' : ''}`} key={item.id}>
                      <button
                        type="button"
                        className="preset-select-area"
                        onClick={() => onSelect(item)}
                      >
                        <div className="preset-info">
                          <div className="preset-name-line">
                            <span className="preset-name">{item.name}</span>
                            <span className="preset-title">{item.sourceLabel}</span>
                          </div>
                          <p className="preset-quote">{item.ambition.tagline}</p>
                        </div>
                        <div className="preset-side">
                          <span className={`stat-rank rank-${overall.toLowerCase()}`}>{overall}</span>
                          <span className="preset-amb">
                            {ui.presetAmbPrefix} {item.ambition.score}%
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        aria-label={`${ui.rosterDeleteAria} ${item.name}`}
                        onClick={() => onDeleteRetainer(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })
              )}
            </>
          )}

          {tab === 'duo' && (
            <div className="duo-panel">
              {pool.length < 2 ? (
                <p className="field-hint">{ui.duoNeedTwo}</p>
              ) : (
                <>
                  <div className="duo-selectors">
                    <label className="duo-select-wrap">
                      <span>{ui.duoPickA}</span>
                      <select
                        className="text-input"
                        value={duoA?.id ?? ''}
                        onChange={(e) => setDuoAId(e.target.value)}
                      >
                        {pool.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({getOverallRank(p)})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="duo-select-wrap">
                      <span>{ui.duoPickB}</span>
                      <select
                        className="text-input"
                        value={duoB?.id ?? ''}
                        onChange={(e) => setDuoBId(e.target.value)}
                      >
                        {pool.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({getOverallRank(p)})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {duoReport && duoA && duoB && (
                    <div className="duo-result">
                      <div className="duo-metrics">
                        <div className="duo-metric">
                          <span>{ui.duoSynergy}</span>
                          <strong>{duoReport.synergy}%</strong>
                        </div>
                        <div className="duo-metric">
                          <span>{ui.duoAmbDelta}</span>
                          <strong className={duoReport.ambitionDelta >= 35 ? 'is-danger' : ''}>
                            {duoReport.ambitionDelta}%
                          </strong>
                        </div>
                      </div>

                      <div className="duo-roles">
                        <span className="hud-source-chip">
                          {duoA.name}：{duoReport.roleA}
                        </span>
                        <span className="hud-source-chip">
                          {duoB.name}：{duoReport.roleB}
                        </span>
                      </div>

                      <div className="duo-bars">
                        {STAT_META.map(({ key }) => (
                          <div className="duo-stat-row" key={key}>
                            <span className="duo-stat-val duo-stat-val--a">{duoA.stats[key].max}</span>
                            <div className="duo-bar-track duo-bar-track--left">
                              <div className="duo-bar-a" style={{ width: `${duoA.stats[key].max}%` }} />
                            </div>
                            <span className="duo-stat-label">{ui.statLabels[key].main}</span>
                            <div className="duo-bar-track">
                              <div className="duo-bar-b" style={{ width: `${duoB.stats[key].max}%` }} />
                            </div>
                            <span className="duo-stat-val duo-stat-val--b">{duoB.stats[key].max}</span>
                          </div>
                        ))}
                      </div>

                      <p className="duo-verdict">{duoReport.verdict}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'scorecard' && (
            <div className="scorecard-form">
              <div className="duo-selectors">
                <label className="duo-select-wrap">
                  <span>{ui.importTextNamePlaceholder.split('/')[0]}</span>
                  <input
                    type="text"
                    className="text-input"
                    value={scName}
                    onChange={(e) => setScName(e.target.value)}
                    placeholder="Alex"
                  />
                </label>
                <label className="duo-select-wrap">
                  <span>{ui.scorecardRoleLabel}</span>
                  <input
                    type="text"
                    className="text-input"
                    value={scRole}
                    onChange={(e) => setScRole(e.target.value)}
                    placeholder="Tech Lead"
                  />
                </label>
              </div>

              {STAT_META.map(({ key }) => (
                <div className="score-row" key={key}>
                  <span>{ui.statLabels[key].main}</span>
                  <div className="score-pills">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`score-pill ${scRatings[key] === n ? 'is-active' : ''}`}
                        onClick={() => setScRatings((prev) => ({ ...prev, [key]: n }))}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="score-row">
                <span>{ui.presetAmbPrefix}</span>
                <div className="score-pills">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`score-pill ${scAmb === n ? 'is-active' : ''}`}
                      onClick={() => setScAmb(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <label className="field-label field-label--spaced" htmlFor="sc-notes">
                {ui.scorecardNotesLabel}
              </label>
              <textarea
                id="sc-notes"
                className="bio-textarea bio-textarea--short"
                value={scNotes}
                onChange={(e) => setScNotes(e.target.value)}
                placeholder={ui.scorecardNotesPlaceholder}
              />

              <div className="modal-actions modal-actions--split">
                <button type="button" className="btn-ghost" onClick={() => void handleCopyScorecard()}>
                  {scCopied ? <Check size={15} /> : <Copy size={15} />}
                  {scCopied ? ui.scorecardCopiedBtn : ui.scorecardCopyMdBtn}
                </button>
                <button type="button" className="btn-primary" onClick={handleSaveScorecard}>
                  <ClipboardList size={15} />
                  {ui.scorecardSaveBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
