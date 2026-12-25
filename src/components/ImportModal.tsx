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
  Sparkles,
  FileUp,
  ExternalLink,
  Nfc,
  Bluetooth,
} from 'lucide-react';
import { fetchGitHubProfile, parseJdMatchProfile, parseTextToProfile } from '../data/profileParser';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import {
  analyzeWithByokLlm,
  clearLlmConfig,
  loadLlmConfig,
  saveLlmConfig,
  type LlmConfig,
} from '../lib/llmParser';
import { extractTextFromPdf } from '../lib/pdfExtract';
import {
  isWebBluetoothSupported,
  isWebNfcSupported,
  scanBleBadgeOnce,
  scanWebNfcOnce,
} from '../lib/proximitySensors';

type ImportTab = 'text' | 'github' | 'jd' | 'ai' | 'photo' | 'json';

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
  const [pdfLoading, setPdfLoading] = useState(false);
  const [ghInput, setGhInput] = useState('');
  const [ghLoading, setGhLoading] = useState(false);
  const [nfcLoading, setNfcLoading] = useState(false);
  const [jdText, setJdText] = useState('');
  const [jdCvText, setJdCvText] = useState('');
  const [llmCfg, setLlmCfg] = useState<LlmConfig>(() => loadLlmConfig());
  const [aiLoading, setAiLoading] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(currentProfile, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const pdfRef = useRef<HTMLInputElement | null>(null);
  const pdfTargetRef = useRef<'bio' | 'jd'>('bio');
  const ui = UI_TEXT[locale];

  const switchTab = (next: ImportTab) => {
    setTab(next);
    setError(null);
  };

  const handlePdfPick = async (file: File) => {
    setError(null);
    setPdfLoading(true);
    try {
      const extracted = await extractTextFromPdf(file);
      if (!extracted) {
        setError(ui.pdfErr);
      } else if (pdfTargetRef.current === 'jd') {
        setJdCvText(extracted);
      } else {
        setBioText(extracted);
      }
    } catch {
      setError(ui.pdfErr);
    } finally {
      setPdfLoading(false);
    }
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

  const handleFetchGitHub = async (override?: string) => {
    const query = override ?? ghInput;
    setError(null);
    setGhLoading(true);
    const result = await fetchGitHubProfile(query, locale);
    setGhLoading(false);
    if (result.error || !result.profile) {
      setError(result.error ?? ui.importInvalidFallback);
      return;
    }
    onApply(result.profile);
  };

  const handleProximityRead = async (kind: 'nfc' | 'ble') => {
    setError(null);
    if (kind === 'nfc') setNfcLoading(true);
    try {
      const res = kind === 'nfc' ? await scanWebNfcOnce(locale) : await scanBleBadgeOnce(locale);
      if (res.profile) {
        onApply(res.profile);
      } else if (res.githubUser) {
        await handleFetchGitHub(res.githubUser);
      } else {
        setError(ui.proximityEmpty);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!/cancel/i.test(msg)) setError(ui.proximityEmpty);
    } finally {
      if (kind === 'nfc') setNfcLoading(false);
    }
  };

  const hasWebNfc = isWebNfcSupported();
  const hasWebBle = isWebBluetoothSupported();

  const handleAnalyzeAi = async () => {
    setError(null);
    saveLlmConfig(llmCfg);
    setAiLoading(true);
    const result = await analyzeWithByokLlm(llmCfg, bioText, locale);
    setAiLoading(false);
    if (result.error || !result.profile) {
      setError(result.error ?? ui.aiRequestErr);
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
      <input
        ref={pdfRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handlePdfPick(file);
          e.target.value = '';
        }}
      />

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
          <button type="button" role="tab" aria-selected={tab === 'text'} className={`tab-btn ${tab === 'text' ? 'is-active' : ''}`} onClick={() => switchTab('text')}>
            <FileText size={13} />
            <span>{ui.importTabText}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'github'} className={`tab-btn ${tab === 'github' ? 'is-active' : ''}`} onClick={() => switchTab('github')}>
            <Github size={13} />
            <span>{ui.importTabGithub}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'jd'} className={`tab-btn ${tab === 'jd' ? 'is-active' : ''}`} onClick={() => switchTab('jd')}>
            <Briefcase size={13} />
            <span>{ui.importTabJd}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'ai'} className={`tab-btn ${tab === 'ai' ? 'is-active' : ''}`} onClick={() => switchTab('ai')}>
            <Sparkles size={13} />
            <span>{ui.importTabAi}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'photo'} className={`tab-btn ${tab === 'photo' ? 'is-active' : ''}`} onClick={() => switchTab('photo')}>
            <ImagePlus size={13} />
            <span>{ui.importTabPhoto}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'json'} className={`tab-btn ${tab === 'json' ? 'is-active' : ''}`} onClick={() => switchTab('json')}>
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
              <div className="inline-head">
                <label className="field-label" htmlFor="cv-name-input">
                  {ui.importTextNameLabel}
                </label>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={pdfLoading}
                  onClick={() => {
                    pdfTargetRef.current = 'bio';
                    pdfRef.current?.click();
                  }}
                >
                  {pdfLoading ? <Loader2 size={13} className="spin" /> : <FileUp size={13} />}
                  {pdfLoading ? ui.pdfReading : ui.pdfUploadBtn}
                </button>
              </div>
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
              {ghInput.trim().length >= 2 && (
                <div className="quick-search-box">
                  <div className="quick-search-label">{ui.quickLookupLabel}</div>
                  <div className="quick-search-row">
                    <a
                      className="btn-ghost btn-sm"
                      href={`https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(ghInput.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={12} />
                      LinkedIn
                    </a>
                    <a
                      className="btn-ghost btn-sm"
                      href={`https://www.google.com/search?q=${encodeURIComponent(ghInput.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={12} />
                      Google
                    </a>
                    <a
                      className="btn-ghost btn-sm"
                      href={`https://x.com/search?q=${encodeURIComponent(ghInput.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={12} />
                      X
                    </a>
                  </div>
                  <p className="quick-search-hint">{ui.quickLookupHint}</p>
                </div>
              )}

              <div className="proximity-box">
                <div className="quick-search-label">{ui.proximityTitle}</div>
                <div className="quick-search-row">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={!hasWebNfc || nfcLoading}
                    onClick={() => void handleProximityRead('nfc')}
                  >
                    {nfcLoading ? <Loader2 size={13} className="spin" /> : <Nfc size={13} />}
                    {nfcLoading ? ui.nfcReading : ui.nfcReadBtn}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={!hasWebBle}
                    onClick={() => void handleProximityRead('ble')}
                  >
                    <Bluetooth size={13} />
                    {ui.bleScanBtn}
                  </button>
                </div>
                <p className="proximity-note">
                  {hasWebNfc || hasWebBle ? ui.bleHint : ui.proximityIosNote}
                </p>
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
              <div className="inline-head field-label--spaced">
                <label className="field-label" htmlFor="jd-cv-textarea">
                  {ui.jdCvLabel}
                </label>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={pdfLoading}
                  onClick={() => {
                    pdfTargetRef.current = 'jd';
                    pdfRef.current?.click();
                  }}
                >
                  {pdfLoading ? <Loader2 size={13} className="spin" /> : <FileUp size={13} />}
                  {pdfLoading ? ui.pdfReading : ui.pdfUploadBtn}
                </button>
              </div>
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

          {tab === 'ai' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAnalyzeAi();
              }}
            >
              <div className="duo-selectors">
                <label className="duo-select-wrap">
                  <span>{ui.aiProviderLabel}</span>
                  <select
                    className="text-input"
                    value={llmCfg.provider}
                    onChange={(e) => {
                      const provider = e.target.value === 'openai' ? 'openai' : 'gemini';
                      setLlmCfg((prev) => ({
                        ...prev,
                        provider,
                        model: provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash',
                      }));
                    }}
                  >
                    <option value="gemini">Google Gemini</option>
                    <option value="openai">OpenAI</option>
                  </select>
                </label>
                <label className="duo-select-wrap">
                  <span>{ui.aiModelLabel}</span>
                  <input
                    type="text"
                    className="text-input"
                    value={llmCfg.model}
                    onChange={(e) => setLlmCfg((prev) => ({ ...prev, model: e.target.value }))}
                  />
                </label>
              </div>
              <label className="field-label field-label--spaced" htmlFor="ai-key-input">
                {ui.aiKeyLabel}
              </label>
              <input
                id="ai-key-input"
                type="password"
                className="text-input"
                placeholder={ui.aiKeyPlaceholder}
                value={llmCfg.apiKey}
                onChange={(e) => setLlmCfg((prev) => ({ ...prev, apiKey: e.target.value }))}
                autoComplete="off"
              />
              <textarea
                className="bio-textarea bio-textarea--short"
                value={bioText}
                onChange={(e) => {
                  setBioText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={ui.importTextPlaceholder}
              />
              <p className="field-hint">{ui.aiHint}</p>
              {error && <p className="form-error">{error}</p>}
              <div className="modal-actions modal-actions--split">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    clearLlmConfig();
                    setLlmCfg((prev) => ({ ...prev, apiKey: '' }));
                  }}
                >
                  {ui.aiClearKeyBtn}
                </button>
                <button type="submit" className="btn-primary" disabled={aiLoading}>
                  {aiLoading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  {aiLoading ? ui.aiLoading : ui.aiBtn}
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
