import { useState } from 'react';
import { X, Copy, Check, Upload } from 'lucide-react';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';

interface ImportModalProps {
  currentProfile: AppraisalProfile;
  onClose: () => void;
  onApply: (profile: AppraisalProfile) => void;
}

export function ImportModal({ currentProfile, onClose, onApply }: ImportModalProps) {
  const [text, setText] = useState(() => JSON.stringify(currentProfile, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('未能自動複製，請手動全選複製。Clipboard permission denied.');
    }
  };

  const handleApply = () => {
    const result = parseProfileJson(text);
    if (result.error || !result.profile) {
      setError(result.error ?? '無效資料');
      return;
    }
    setError(null);
    onApply(result.profile);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="匯入或匯出檔案">
      <div className="modal-card modal-card--wide">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">Data Boundary · JSON 匯入</span>
            <h3 className="modal-title">駁入真實資料預覽</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="field-hint">
            未來將 CV、GitHub、Team Skill Matrix 轉成同一個 JSON schema，HUD 唔洗改任何 code 就可以即插即用。
          </p>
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
              {copied ? '已複製' : '複製 JSON'}
            </button>
            <button type="button" className="btn-primary" onClick={handleApply}>
              <Upload size={15} />
              套用到 HUD
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
