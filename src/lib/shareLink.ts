import QRCode from 'qrcode';
import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import type { Locale } from '../i18n/locale';

const HASH_PREFIX = 'card=';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    Math.ceil(b64url.length / 4) * 4,
    '=',
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes an AppraisalProfile cleanly into a zero-backend shareable URL hash.
 */
export function buildShareUrl(profile: AppraisalProfile): string {
  const compact = {
    name: profile.name,
    titleZh: profile.titleZh,
    titleEn: profile.titleEn,
    sourceLabel: profile.sourceLabel,
    stats: profile.stats,
    ambition: profile.ambition,
    aptitudes: profile.aptitudes,
    rareTrait: profile.rareTrait,
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(compact));
  const encoded = bytesToBase64Url(jsonBytes);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${HASH_PREFIX}${encoded}`;
}

/**
 * Decodes and validates a shared `#card=...` URL hash if present.
 */
export function readSharedProfileFromHash(locale: Locale): AppraisalProfile | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash.startsWith(HASH_PREFIX)) return null;

  try {
    const encoded = hash.slice(HASH_PREFIX.length);
    const bytes = base64UrlToBytes(encoded);
    const rawJson = new TextDecoder().decode(bytes);
    const parsed = parseProfileJson(rawJson, locale);
    return parsed.profile ?? null;
  } catch {
    return null;
  }
}

export function clearSharedHash(): void {
  if (typeof window === 'undefined') return;
  if (window.location.hash.startsWith(`#${HASH_PREFIX}`)) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
}

const GH_PREFIX = 'gh=';

/**
 * Extracts a public GitHub username from `#gh=<user>` or `?gh=<user>` deep link.
 */
export function readSharedGitHubUsername(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace(/^#/, '');
  let candidate = '';
  if (hash.startsWith(GH_PREFIX)) {
    candidate = hash.slice(GH_PREFIX.length).split('&')[0];
  } else {
    const params = new URLSearchParams(window.location.search);
    candidate = params.get('gh') ?? '';
  }
  const cleaned = decodeURIComponent(candidate).trim().replace(/^@/, '');
  if (!cleaned || !/^[a-zA-Z0-9-]{1,39}$/.test(cleaned)) return null;
  return cleaned;
}

export function clearGitHubDeepLink(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  let changed = false;
  if (url.searchParams.has('gh')) {
    url.searchParams.delete('gh');
    changed = true;
  }
  if (url.hash.startsWith(`#${GH_PREFIX}`)) {
    url.hash = '';
    changed = true;
  }
  if (changed) {
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return await QRCode.toDataURL(url, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#041024ff',
      light: '#eef8ffff',
    },
  });
}
