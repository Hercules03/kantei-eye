import { useState } from 'react';
import { X, Users, BookmarkCheck, GitCompareArrows, Trash2 } from 'lucide-react';
import { getOverallRank } from '../data/providers';
import { analyzeRoster, compareDuo } from '../data/roster';
import { STAT_META, type AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

type RosterTab = 'presets' | 'saved' | 'duo';

interface RosterModalProps {
  presets: AppraisalProfile[];
  roster: AppraisalProfile[];
  activeId: string;
  locale: Locale;
  onClose: () => void;
  onSelect: (profile: AppraisalProfile) => void;
  onDeleteRetainer: (id: string) => void;
}

export function RosterModal({
  presets,
  roster,
  activeId,
  locale,
  onClose,
  onSelect,
  onDeleteRetainer,
}: RosterModalProps) {
  const ui = UI_TEXT[locale];
  const [tab, setTab] = useState<RosterTab>(roster.length > 0 ? 'saved' : 'presets');
  const pool = [...roster, ...presets.filter((p) => !roster.some((r) => r.id === p.id))];
  const [duoAId, setDuoAId] = useState<string>(pool[0]?.id ?? '');
  const [duoBId, setDuoBId] = useState<string>(pool[1]?.id ?? pool[0]?.id ?? '');

  const coverage = analyzeRoster(roster, locale);
  const duoA = pool.find((p) => p.id === duoAId) ?? pool[0];
  const duoB = pool.find((p) => p.id === duoBId) ?? pool[1] ?? pool[0];
  const duoReport = duoA && duoB && duoA.id !== duoB.id ? compareDuo(duoA, duoB, locale) : null;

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
                  : ui.rosterTabDuo}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={ui.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="tab-row" role="tablist">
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
              {coverage && (
                <div className="coverage-box">
                  <div className="coverage-bars">
                    {STAT_META.map(({ key }) => (
                      <div key={key} className="coverage-cell">
                        <div className="coverage-top">
                          <span>{ui.statLabels[key].main}</span>
                          <strong>{coverage.peaks[key]}</strong>
                        </div>
                        <div className="coverage-track">
                          <div
                            className={`coverage-fill ${coverage.weakestKey === key ? 'is-weak' : ''}`}
                            style={{ width: `${coverage.peaks[key]}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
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
        </div>
      </div>
    </div>
  );
}
