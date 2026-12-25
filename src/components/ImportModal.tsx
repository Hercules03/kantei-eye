import { useRef, useState } from 'react';
import {
  X,
  Copy,
  Check,
  Upload,
  FileText,
  Github,
  FileJson2,
  Loader2,
  Briefcase,
  ImagePlus,
} from 'lucide-react';
import { fetchGitHubProfile, parseJdMatchProfile, parseTextToProfile } from '../data/profileParser';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

type ImportTab = 'text' | 'github' | 'jd' | 'photo' | 'json';

interface ImportModalProps {
  currentProfile: AppraisalProfile;
  locale: Locale;
  onClose: () => void;
  onApply: (profile: AppraisalProfile) => void;
  onPickPhoto: (file: File) => void;
}

export function ImportModal({
  currentProfile,
  locale,
  onClose,
  onApply,
  onPickPhoto,
}: ImportModalProps) {
  const [tab, setTab] = useState<ImportTab>('text');
  const [bioName, setBioName] = useState('');
  const [bioText, setBioText] = useState('');
  const [ghInput, setGhInput] = useState('');
  const [ghLoading, setGhLoading] = useState(false);
  const [jdText, setJdText] = useState('');
  const [jdCvText, setJdCvText] = useState('');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(currentProfile, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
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

  const handleParseJd = () => {
    const result = parseJdMatchProfile(jdText, jdCvText, bioName, locale);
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

        <div className="tab-row tab-row--scroll" role="tablist" aria-label={ui.importEyebrow}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'text'}
            className={`tab-btn ${tab === 'text' ? 'is-active' : ''}`}
            onClick={() => switchTab('text')}
          >
            <FileText size={13} />
            <span>{ui.importTabText}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'github'}
            className={`tab-btn ${tab === 'github' ? 'is-active' : ''}`}
            onClick={() => switchTab('github')}
          >
            <Github size={13} />
            <span>{ui.importTabGithub}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'jd'}
            className={`tab-btn ${tab === 'jd' ? 'is-active' : ''}`}
            onClick={() => switchTab('jd')}
          >
            <Briefcase size={13} />
            <span>{ui.importTabJd}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'photo'}
            className={`tab-btn ${tab === 'photo' ? 'is-active' : ''}`}
            onClick={() => switchTab('photo')}
          >
            <ImagePlus size={13} />
            <span>{ui.importTabPhoto}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'json'}
            className={`tab-btn ${tab === 'json' ? 'is-active' : ''}`}
            onClick={() => switchTab('json')}
          >
            <FileJson2 size={13} />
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

          {tab === 'jd' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleParseJd();
              }}
            >
              <label className="field-label" htmlFor="jd-name-input">
                {ui.importTextNameLabel}
              </label>
              <input
                id="jd-name-input"
                type="text"
                className="text-input"
                placeholder={ui.importTextNamePlaceholder}
                value={bioName}
                onChange={(e) => setBioName(e.target.value)}
                maxLength={28}
                autoComplete="off"
              />
              <label className="field-label field-label--spaced" htmlFor="jd-textarea">
                {ui.jdLabel}
              </label>
              <textarea
                id="jd-textarea"
                className="bio-textarea bio-textarea--short"
                value={jdText}
                onChange={(e) => {
                  setJdText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={ui.jdPlaceholder}
              />
              <label className="field-label field-label--spaced" htmlFor="jd-cv-textarea">
                {ui.jdCvLabel}
              </label>
              <textarea
                id="jd-cv-textarea"
                className="bio-textarea bio-textarea--short"
                value={jdCvText}
                onChange={(e) => {
                  setJdCvText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={ui.importTextPlaceholder}
              />
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  <Briefcase size={15} />
                  {ui.jdBtn}
                </button>
              </div>
            </form>
          )}

          {tab === 'photo' && (
            <div className="photo-pick-panel">
              <p className="field-label">{ui.photoLabel}</p>
              <p className="field-hint">{ui.photoHint}</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onPickPhoto(file);
                    onClose();
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="btn-primary btn-lg"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus size={18} />
                {ui.photoPickBtn}
              </button>
            </div>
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
