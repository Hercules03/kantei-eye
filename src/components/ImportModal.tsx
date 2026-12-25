import { useState } from 'react';
import { X, Copy, Check, Upload, FileText, Github, FileJson2, Loader2 } from 'lucide-react';
import { fetchGitHubProfile, parseTextToProfile } from '../data/profileParser';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

type ImportTab = 'text' | 'github' | 'json';

interface ImportModalProps {
  currentProfile: AppraisalProfile;
  locale: Locale;
  onClose: () => void;
  onApply: (profile: AppraisalProfile) => void;
}

export function ImportModal({ currentProfile, locale, onClose, onApply }: ImportModalProps) {
  const [tab, setTab] = useState<ImportTab>('text');
  const [bioName, setBioName] = useState('');
  const [bioText, setBioText] = useState('');
  const [ghInput, setGhInput] = useState('');
  const [ghLoading, setGhLoading] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(currentProfile, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const ui = UI_TEXT[locale];

  const switchTab = (next: ImportTab) => {
    setTab(next);
    setError(null);
  };

  const handleParseText = () => {
    const result = parseTextToProfile(bioText, bioName, locale);
    if (result.error || !result.profile) {
      setError(result.error ?? ui.importInvalidFallback);
      return;
    }
    setError(null);
    onApply(result.profile);
  };

  const handleFetchGitHub = async () => {
    setError(null);
    setGhLoading(true);
    const result = await fetchGitHubProfile(ghInput, locale);
    setGhLoading(false);
    if (result.error || !result.profile) {
      setError(result.error ?? ui.importInvalidFallback);
      return;
    }
    onApply(result.profile);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError(ui.importClipboardErr);
    }
  };

  const handleApplyJson = () => {
    const result = parseProfileJson(jsonText, locale);
    if (result.error || !result.profile) {
      setError(result.error ?? ui.importInvalidFallback);
      return;
    }
    setError(null);
    onApply(result.profile);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.importTitle}>
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{ui.importEyebrow}</span>
            <h3 className="modal-title">{ui.importTitle}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={ui.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="tab-row" role="tablist" aria-label={ui.importEyebrow}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'text'}
            className={`tab-btn ${tab === 'text' ? 'is-active' : ''}`}
            onClick={() => switchTab('text')}
          >
            <FileText size={14} />
            <span>{ui.importTabText}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'github'}
            className={`tab-btn ${tab === 'github' ? 'is-active' : ''}`}
            onClick={() => switchTab('github')}
          >
            <Github size={14} />
            <span>{ui.importTabGithub}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'json'}
            className={`tab-btn ${tab === 'json' ? 'is-active' : ''}`}
            onClick={() => switchTab('json')}
          >
            <FileJson2 size={14} />
            <span>{ui.importTabJson}</span>
          </button>
        </div>

        <div className="modal-body">
          {tab === 'text' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleParseText();
              }}
            >
              <label className="field-label" htmlFor="cv-name-input">
                {ui.importTextNameLabel}
              </label>
              <input
                id="cv-name-input"
                type="text"
                className="text-input"
                placeholder={ui.importTextNamePlaceholder}
                value={bioName}
                onChange={(e) => setBioName(e.target.value)}
                maxLength={28}
                autoComplete="off"
              />
              <textarea
                className="bio-textarea"
                value={bioText}
                onChange={(e) => {
                  setBioText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={ui.importTextPlaceholder}
                aria-label={ui.importTabText}
              />
              <p className="field-hint">{ui.importTextHint}</p>
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  <Upload size={15} />
                  {ui.importTextBtn}
                </button>
              </div>
            </form>
          )}

          {tab === 'github' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleFetchGitHub();
              }}
            >
              <label className="field-label" htmlFor="github-user-input">
                {ui.githubLabel}
              </label>
              <input
                id="github-user-input"
                type="text"
                className="text-input"
                placeholder={ui.githubPlaceholder}
                value={ghInput}
                onChange={(e) => {
                  setGhInput(e.target.value);
                  if (error) setError(null);
                }}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
              />
              <p className="field-hint">{ui.githubHint}</p>
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions">
                <button type="submit" className="btn-primary" disabled={ghLoading}>
                  {ghLoading ? <Loader2 size={15} className="spin" /> : <Github size={15} />}
                  {ghLoading ? ui.githubLoading : ui.githubBtn}
                </button>
              </div>
            </form>
          )}

          {tab === 'json' && (
            <>
              <p className="field-hint">{ui.importHint}</p>
              <textarea
                className="json-textarea"
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  if (error) setError(null);
                }}
                spellCheck={false}
                aria-label="AppraisalProfile JSON"
              />
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions modal-actions--split">
                <button type="button" className="btn-ghost" onClick={handleCopyJson}>
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? ui.importCopiedBtn : ui.importCopyBtn}
                </button>
                <button type="button" className="btn-primary" onClick={handleApplyJson}>
                  <Upload size={15} />
                  {ui.importApplyBtn}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
