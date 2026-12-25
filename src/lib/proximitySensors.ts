import { parseProfileJson } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import type { Locale } from '../i18n/locale';

export interface ProximityResult {
  profile?: AppraisalProfile;
  githubUser?: string;
  raw?: string;
}

export function isWebNfcSupported(): boolean {
  return typeof window !== 'undefined' && 'NDEFReader' in window;
}

export function isWebBluetoothSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as Navigator & { bluetooth?: { requestDevice?: unknown } }).bluetooth?.requestDevice === 'function'
  );
}

function decodeBadgeText(raw: string, locale: Locale): ProximityResult {
  const trimmed = raw.trim();
  const hashIdx = trimmed.indexOf('#card=');
  if (hashIdx >= 0) {
    try {
      const encoded = trimmed.slice(hashIdx + 6).split('&')[0];
      const padded = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(
        Math.ceil(encoded.length / 4) * 4,
        '=',
      );
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const jsonText = new TextDecoder().decode(bytes);
      const parsed = parseProfileJson(jsonText, locale).profile;
      if (parsed) return { profile: parsed, raw: trimmed };
    } catch {
      // Fall through to handle checks.
    }
  }

  const ghMatch =
    trimmed.match(/[#?&]gh=([a-zA-Z0-9-]{1,39})/i) ??
    trimmed.match(/github\.com\/([a-zA-Z0-9-]{1,39})(?:[/?#]|$)/i) ??
    trimmed.match(/^(?:kantei|gh):([a-zA-Z0-9-]{1,39})$/i);
  if (ghMatch?.[1]) return { githubUser: ghMatch[1], raw: trimmed };

  return { raw: trimmed };
}

/**
 * Android Chrome Web NFC single-read listener (experimental, requires HTTPS + user gesture).
 */
export async function scanWebNfcOnce(locale: Locale): Promise<ProximityResult> {
  if (!isWebNfcSupported()) throw new Error('Web NFC unsupported');
  const NdefCtor = (window as unknown as {
    NDEFReader: new () => {
      scan: (opts?: { signal?: AbortSignal }) => Promise<void>;
      onreading: ((ev: { message: { records: Array<{ recordType: string; data?: DataView }> } }) => void) | null;
      onreadingerror: (() => void) | null;
    };
  }).NDEFReader;

  const reader = new NdefCtor();
  const controller = new AbortController();

  return await new Promise<ProximityResult>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      controller.abort();
      reject(new Error('NFC scan timed out'));
    }, 15000);

    reader.onreading = (ev) => {
      window.clearTimeout(timer);
      controller.abort();
      const decoder = new TextDecoder();
      for (const rec of ev.message.records) {
        if (!rec.data) continue;
        const text = decoder.decode(rec.data);
        const parsed = decodeBadgeText(text, locale);
        if (parsed.profile || parsed.githubUser) {
          resolve(parsed);
          return;
        }
      }
      resolve({});
    };

    reader.onreadingerror = () => {
      window.clearTimeout(timer);
      controller.abort();
      reject(new Error('NFC read error'));
    };

    reader.scan({ signal: controller.signal }).catch((err) => {
      window.clearTimeout(timer);
      reject(err);
    });
  });
}

/**
 * Consented Web Bluetooth beacon picker looking for smart-glass/badge broadcasts named
 * `gh:<username>` or `kantei:<username>` (Android / Desktop Chrome only).
 */
export async function scanBleBadgeOnce(locale: Locale): Promise<ProximityResult> {
  if (!isWebBluetoothSupported()) throw new Error('Web Bluetooth unsupported');
  const bt = (navigator as Navigator & {
    bluetooth: {
      requestDevice: (opts: {
        filters: Array<{ namePrefix: string }>;
      }) => Promise<{ name?: string }>;
    };
  }).bluetooth;

  const device = await bt.requestDevice({
    filters: [{ namePrefix: 'gh:' }, { namePrefix: 'kantei:' }],
  });
  return decodeBadgeText(device.name ?? '', locale);
}
