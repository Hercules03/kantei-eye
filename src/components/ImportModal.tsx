import { useState } from 'react';
import { X, Copy, Check, Upload } from 'lucide-react';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface ImportModalProps {
  currentProfile: AppraisalProfile;
  locale: Locale;
  onClose: () => void;
  onApply: (profile: AppraisalProfile) => void;
}

export function ImportModal({ currentProfile, locale, onClose, onApply }: ImportModalProps) {
  const [text, setText] = useState(() => JSON.stringify(currentProfile, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const ui = UI_TEXT[locale];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError(ui.importClipboardErr);
    }
  };

  const handleApply = () => {
    const result = parseProfileJson(text, locale);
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

        <div className="modal-body">
          <p className="field-hint">{ui.importHint}</p>
          <textarea
            className="json-textarea"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            spellCheck={false}
            aria-label="AppraisalProfile JSON"
          />
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions modal-actions--split">
            <button type="button" className="btn-ghost" onClick={handleCopy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? ui.importCopiedBtn : ui.importCopyBtn}
            </button>
            <button type="button" className="btn-primary" onClick={handleApply}>
              <Upload size={15} />
              {ui.importApplyBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
