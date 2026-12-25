import jsQR from 'jsqr';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import type { Locale } from '../i18n/locale';

let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function decodeCardPayload(raw: string, locale: Locale): AppraisalProfile | null {
  try {
    const hashIdx = raw.indexOf('#card=');
    if (hashIdx >= 0) {
      const encoded = raw.slice(hashIdx + 6).split('&')[0];
      const padded = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(
        Math.ceil(encoded.length / 4) * 4,
        '=',
      );
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const jsonText = new TextDecoder().decode(bytes);
      return parseProfileJson(jsonText, locale).profile ?? null;
    }
    if (raw.trim().startsWith('{')) {
      return parseProfileJson(raw, locale).profile ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

function extractQrGitHubUser(raw: string): string | null {
  const trimmed = raw.trim();
  const hashMatch = trimmed.match(/[#?&]gh=([a-zA-Z0-9-]{1,39})/i);
  if (hashMatch?.[1]) return hashMatch[1];
  const urlMatch = trimmed.match(/github\.com\/([a-zA-Z0-9-]{1,39})(?:[/?#]|$)/i);
  if (urlMatch?.[1]) {
    const reserved = new Set(['features', 'pricing', 'topics', 'explore', 'login', 'orgs', 'settings']);
    if (!reserved.has(urlMatch[1].toLowerCase())) return urlMatch[1];
  }
  return null;
}

function extractQrLinkedInUrl(raw: string): string | null {
  const match = raw.trim().match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([a-zA-Z0-9-_%]+)/i);
  return match ? match[0] : null;
}

/**
 * Scans a live video frame for a voluntarily shared kantei-eye QR badge (`#card=...`, JSON,
 * public `github.com/<user>` / `#gh=<user>`, or `linkedin.com/in/<slug>` QR code).
 * Uses pure-JS jsQR so it works reliably on iPhone Safari without BarcodeDetector.
 */
export function scanQrBadgeFromVideo(
  video: HTMLVideoElement,
  locale: Locale,
): { profile?: AppraisalProfile; githubUser?: string; linkedinUrl?: string; raw?: string } | null {
  if (!video.videoWidth || !video.videoHeight) return null;
  const maxDim = 480;
  const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
  const w = Math.max(1, Math.round(video.videoWidth * scale));
  const h = Math.max(1, Math.round(video.videoHeight * scale));

  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!scratchCtx) return null;
  if (scratchCanvas.width !== w) scratchCanvas.width = w;
  if (scratchCanvas.height !== h) scratchCanvas.height = h;

  scratchCtx.drawImage(video, 0, 0, w, h);
  const imageData = scratchCtx.getImageData(0, 0, w, h);
  const hit = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
  if (!hit?.data) return null;

  const profile = decodeCardPayload(hit.data, locale);
  if (profile) return { profile, raw: hit.data };
  const githubUser = extractQrGitHubUser(hit.data);
  if (githubUser) return { githubUser, raw: hit.data };
  const linkedinUrl = extractQrLinkedInUrl(hit.data);
  if (linkedinUrl) return { linkedinUrl, raw: hit.data };
  return { raw: hit.data };
}
