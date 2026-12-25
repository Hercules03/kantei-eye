import { useEffect, useState } from 'react';
import {
  X,
  Download,
  Share2,
  Loader2,
  Camera,
  QrCode,
  Copy,
  Check,
  FileCode2,
  BookmarkPlus,
  BookmarkCheck,
  Image as ImageIcon,
} from 'lucide-react';
import {
  buildVCardString,
  loadVCardFields,
  saveVCardFields,
  type VCardFields,
} from '../data/careerTools';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';
import { buildLinkedInBlurb, buildMarkdownBio } from '../lib/bioExport';
import { buildShareUrl, generateQrDataUrl } from '../lib/shareLink';

type CaptureTab = 'png' | 'qr' | 'bio';

interface CaptureModalProps {
  locale: Locale;
  profile: AppraisalProfile;
  blob: Blob | null;
  loading: boolean;
  error: string | null;
  isSaved: boolean;
  onSaveRetainer: () => void;
  onClose: () => void;
}

function makeFilename(name: string): string {
  const safe = name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'card';
  return `kantei-eye-${safe}.png`;
}

export function CaptureModal({
  locale,
  profile,
  blob,
  loading,
  error,
  isSaved,
  onSaveRetainer,
  onClose,
}: CaptureModalProps) {
  const ui = UI_TEXT[locale];
  const [tab, setTab] = useState<CaptureTab>('png');
  const [qrMode, setQrMode] = useState<'card' | 'vcard'>('card');
  const [vcard, setVcard] = useState<VCardFields>(() => loadVCardFields(profile.name));
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  useEffect(() => {
    if (tab !== 'qr') return;
    let active = true;
    const payload =
      qrMode === 'vcard'
        ? buildVCardString(vcard, profile)
        : buildShareUrl(profile);
    if (qrMode === 'card') setShareUrl(payload);
    void generateQrDataUrl(payload)
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, qrMode, vcard, profile]);

  const handleDownloadVcf = () => {
    saveVCardFields(vcard);
    const vcf = buildVCardString(vcard, profile);
    const blobObj = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blobObj);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(vcard.name || profile.name).replace(/[^\p{L}\p{N}_-]+/gu, '-')}.vcf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const canNativeShare = (() => {
    if (!blob || typeof navigator === 'undefined' || !navigator.canShare) return false;
    try {
      const file = new File([blob], makeFilename(profile.name), { type: 'image/png' });
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  })();

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = makeFilename(profile.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleShare = async () => {
    if (!blob || !navigator.share) return;
    try {
      const file = new File([blob], makeFilename(profile.name), { type: 'image/png' });
      await navigator.share({
        title: ui.docTitle,
        text: `${profile.name} — ${ui.brandTitle}`,
        files: [file],
      });
    } catch {
      // Dismissed share sheet.
    }
  };

  const copyText = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard fallback omitted intentionally.
    }
  };

  const markdownBio = buildMarkdownBio(profile, locale);
  const linkedInBio = buildLinkedInBlurb(profile, locale);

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

        <div className="tab-row" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'png'}
            className={`tab-btn ${tab === 'png' ? 'is-active' : ''}`}
            onClick={() => setTab('png')}
          >
            <ImageIcon size={13} />
            <span>{ui.captureTabPng}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'qr'}
            className={`tab-btn ${tab === 'qr' ? 'is-active' : ''}`}
            onClick={() => setTab('qr')}
          >
            <QrCode size={13} />
            <span>{ui.captureTabQr}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'bio'}
            className={`tab-btn ${tab === 'bio' ? 'is-active' : ''}`}
            onClick={() => setTab('bio')}
          >
            <FileCode2 size={13} />
            <span>{ui.captureTabBio}</span>
          </button>
        </div>

        <div className="modal-body capture-body">
          {tab === 'png' && (
            <>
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
                      alt={`${ui.captureTitle} ${profile.name}`}
                      className="capture-preview-img"
                    />
                  </div>
                  <p className="field-hint capture-hint">{ui.captureHint}</p>
                  <div className="modal-actions modal-actions--split">
                    <button
                      type="button"
                      className={`btn-ghost ${isSaved ? 'is-saved' : ''}`}
                      onClick={onSaveRetainer}
                    >
                      {isSaved ? <BookmarkCheck size={15} /> : <BookmarkPlus size={15} />}
                      {isSaved ? ui.rosterSavedBtn : ui.rosterSaveBtn}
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
            </>
          )}

          {tab === 'qr' && (
            <div className="qr-panel">
              <div className="segmented-toggle">
                <button
                  type="button"
                  className={`seg-btn ${qrMode === 'card' ? 'is-active' : ''}`}
                  onClick={() => setQrMode('card')}
                >
                  {ui.qrModeCard}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${qrMode === 'vcard' ? 'is-active' : ''}`}
                  onClick={() => setQrMode('vcard')}
                >
                  {ui.qrModeVcard}
                </button>
              </div>

              {qrDataUrl ? (
                <div className="qr-frame">
                  <img src={qrDataUrl} alt="Share QR code" className="qr-img" />
                </div>
              ) : (
                <Loader2 size={26} className="spin" />
              )}

              {qrMode === 'vcard' && (
                <div className="vcard-grid">
                  <input
                    type="text"
                    className="text-input"
                    placeholder={ui.vcardOrgLabel}
                    value={vcard.org}
                    onChange={(e) => {
                      const next = { ...vcard, org: e.target.value };
                      setVcard(next);
                      saveVCardFields(next);
                    }}
                  />
                  <input
                    type="text"
                    className="text-input"
                    placeholder={ui.vcardTitleLabel}
                    value={vcard.title}
                    onChange={(e) => {
                      const next = { ...vcard, title: e.target.value };
                      setVcard(next);
                      saveVCardFields(next);
                    }}
                  />
                  <input
                    type="email"
                    className="text-input"
                    placeholder={ui.vcardEmailLabel}
                    value={vcard.email}
                    onChange={(e) => {
                      const next = { ...vcard, email: e.target.value };
                      setVcard(next);
                      saveVCardFields(next);
                    }}
                  />
                  <input
                    type="url"
                    className="text-input"
                    placeholder={ui.vcardUrlLabel}
                    value={vcard.url}
                    onChange={(e) => {
                      const next = { ...vcard, url: e.target.value };
                      setVcard(next);
                      saveVCardFields(next);
                    }}
                  />
                  <input
                    type="text"
                    className="text-input"
                    placeholder={ui.vcardGithubLabel}
                    value={vcard.github}
                    onChange={(e) => {
                      const next = { ...vcard, github: e.target.value };
                      setVcard(next);
                      saveVCardFields(next);
                    }}
                  />
                </div>
              )}

              {qrMode === 'card' && (
                <>
                  <p className="field-hint capture-hint">{ui.qrHint}</p>
                  <div className="nfc-setup-box">
                    <div className="nfc-setup-head">
                      <span className="nfc-setup-title">{ui.nfcTitle}</span>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => {
                          const base = `${window.location.origin}${window.location.pathname}`;
                          const ghHandle = profile.titleEn.startsWith('@')
                            ? profile.titleEn.slice(1)
                            : '';
                          const nfcUrl =
                            profile.source === 'github' && ghHandle
                              ? `${base}#gh=${encodeURIComponent(ghHandle)}`
                              : shareUrl;
                          void copyText(nfcUrl, 'nfc');
                        }}
                      >
                        {copiedField === 'nfc' ? <Check size={12} /> : <Copy size={12} />}
                        {copiedField === 'nfc' ? ui.nfcCopiedBtn : ui.nfcCopyBtn}
                      </button>
                    </div>
                    <p className="nfc-setup-desc">{ui.nfcDesc}</p>
                  </div>
                </>
              )}
              <div className="modal-actions modal-actions--split">
                <button type="button" className="btn-ghost" onClick={onClose}>
                  <Camera size={15} />
                  {ui.captureRetakeBtn}
                </button>
                {qrMode === 'card' ? (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void copyText(shareUrl, 'link')}
                  >
                    {copiedField === 'link' ? <Check size={15} /> : <Copy size={15} />}
                    {copiedField === 'link' ? ui.qrCopied : ui.qrCopyLink}
                  </button>
                ) : (
                  <button type="button" className="btn-primary" onClick={handleDownloadVcf}>
                    <Download size={15} />
                    {ui.vcardDownloadBtn}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'bio' && (
            <div className="bio-export-panel">
              <div className="bio-block-head">
                <span className="field-label">{ui.bioGithubTitle}</span>
                <button
                  type="button"
                  className="top-btn"
                  onClick={() => void copyText(markdownBio, 'md')}
                >
                  {copiedField === 'md' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedField === 'md' ? ui.bioCopiedBtn : ui.bioCopyBtn}</span>
                </button>
              </div>
              <textarea
                className="json-textarea bio-export-box"
                readOnly
                value={markdownBio}
                aria-label={ui.bioGithubTitle}
              />

              <div className="bio-block-head bio-block-head--spaced">
                <span className="field-label">{ui.bioLinkedInTitle}</span>
                <button
                  type="button"
                  className="top-btn"
                  onClick={() => void copyText(linkedInBio, 'li')}
                >
                  {copiedField === 'li' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedField === 'li' ? ui.bioCopiedBtn : ui.bioCopyBtn}</span>
                </button>
              </div>
              <textarea
                className="bio-textarea bio-textarea--short"
                readOnly
                value={linkedInBio}
                aria-label={ui.bioLinkedInTitle}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
