import { X } from 'lucide-react';
import { getOverallRank } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface PresetModalProps {
  presets: AppraisalProfile[];
  activeId: string;
  locale: Locale;
  onClose: () => void;
  onSelect: (profile: AppraisalProfile) => void;
}

export function PresetModal({ presets, activeId, locale, onClose, onSelect }: PresetModalProps) {
  const text = UI_TEXT[locale];
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={text.presetTitle}>
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{text.presetEyebrow}</span>
            <h3 className="modal-title">{text.presetTitle}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={text.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body preset-list">
          {presets.map((item) => {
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
                    {text.presetAmbPrefix} {item.ambition.score}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
