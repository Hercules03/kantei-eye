import { useEffect, useState } from 'react';
import { X, Download, Share2, Loader2, Camera } from 'lucide-react';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface CaptureModalProps {
  locale: Locale;
  profileName: string;
  blob: Blob | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}

function makeFilename(name: string): string {
  const safe = name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'card';
  return `kantei-eye-${safe}.png`;
}

export function CaptureModal({
  locale,
  profileName,
  blob,
  loading,
  error,
  onClose,
}: CaptureModalProps) {
  const ui = UI_TEXT[locale];
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  const canNativeShare = (() => {
    if (!blob || typeof navigator === 'undefined' || !navigator.canShare) return false;
    try {
      const file = new File([blob], makeFilename(profileName), { type: 'image/png' });
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  })();

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = makeFilename(profileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleShare = async () => {
    if (!blob || !navigator.share) return;
    try {
      const file = new File([blob], makeFilename(profileName), { type: 'image/png' });
      await navigator.share({
        title: ui.docTitle,
        text: `${profileName} — ${ui.brandTitle}`,
        files: [file],
      });
    } catch {
      // User dismissed share sheet; keep modal open silently.
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={ui.captureTitle}>
      <div className="modal-card modal-card--capture">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{ui.captureEyebrow}</span>
            <h3 className="modal-title">{ui.captureTitle}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={ui.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body capture-body">
          {loading && (
            <div className="capture-state">
              <Loader2 size={28} className="spin" />
              <p>{ui.captureLoading}</p>
            </div>
          )}

          {!loading && error && <p className="form-error">{error}</p>}

          {!loading && !error && previewUrl && (
            <>
              <div className="capture-preview-frame">
                <img
                  src={previewUrl}
                  alt={`${ui.captureTitle} ${profileName}`}
                  className="capture-preview-img"
                />
              </div>
              <p className="field-hint capture-hint">{ui.captureHint}</p>
              <div className="modal-actions modal-actions--split">
                <button type="button" className="btn-ghost" onClick={onClose}>
                  <Camera size={15} />
                  {ui.captureRetakeBtn}
                </button>
                <div className="capture-cta-group">
                  {canNativeShare && (
                    <button type="button" className="btn-secondary" onClick={() => void handleShare()}>
                      <Share2 size={15} />
                      {ui.captureShareBtn}
                    </button>
                  )}
                  <button type="button" className="btn-primary" onClick={handleDownload}>
                    <Download size={15} />
                    {ui.captureDownloadBtn}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
