import type { Locale } from '../i18n/locale';

export interface VoiceCoachMetrics {
  active: boolean;
  /** Words-per-minute (or CJK chars/2.2 equivalent WPM). */
  wpm: number;
  /** Total recognized filler words in this session. */
  fillers: number;
  /** Elapsed speaking session duration in seconds. */
  elapsedSec: number;
  /** Ratio (0-100) of time actively producing utterances vs pauses. */
  speakingPct: number;
  /** Latest pace classification. */
  pace: 'idle' | 'slow' | 'optimal' | 'fast';
  /** Short rolling transcript tail for transparency. */
  lastSnippet: string;
}

const FILLER_REGEX =
  /\b(um+|uh+|er+|ah+|like|you know|basically|actually)\b|(其實|即係|嗰個|然後|呃|えっと|あの|その|まあ|なんか)/gi;

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechCtor(): (new () => SpeechRecLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isVoiceCoachSupported(): boolean {
  return Boolean(getSpeechCtor());
}

function countUnits(text: string): number {
  const cjkChars = (text.match(/[\u4e00-\u9fff\u3040-\u30ff]/g) ?? []).length;
  const latinWords = (text.replace(/[\u4e00-\u9fff\u3040-\u30ff]/g, ' ').trim().match(/\S+/g) ?? []).length;
  // Convert CJK characters to approximate English WPM equivalent (~2.2 chars ≈ 1 word).
  return latinWords + cjkChars / 2.2;
}

/**
 * Local opt-in Interview Speech Coach measuring live speaking pace (WPM),
 * filler words, and utterance/pause ratio via Web Speech API.
 */
export function startVoiceCoach(
  locale: Locale,
  onUpdate: (metrics: VoiceCoachMetrics) => void,
  onUnsupportedOrError: (reason: string) => void,
): () => void {
  const Ctor = getSpeechCtor();
  if (!Ctor) {
    onUnsupportedOrError('unsupported');
    return () => {};
  }

  let stopped = false;
  const startMs = Date.now();
  let finalText = '';
  let interimText = '';
  let activeMs = 0;
  let lastResultMs = 0;

  const rec = new Ctor();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = locale === 'ja' ? 'ja-JP' : 'zh-HK';

  const emit = () => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));
    const combined = `${finalText} ${interimText}`.trim();
    const units = countUnits(combined);
    const wpm = elapsedSec >= 3 ? Math.round((units / elapsedSec) * 60) : Math.round(units * 12);
    const fillers = (combined.match(FILLER_REGEX) ?? []).length;
    const speakingPct = Math.min(100, Math.round((activeMs / Math.max(1000, Date.now() - startMs)) * 100));

    let pace: VoiceCoachMetrics['pace'] = 'idle';
    if (units >= 2) {
      if (wpm < 110) pace = 'slow';
      else if (wpm > 175) pace = 'fast';
      else pace = 'optimal';
    }

    onUpdate({
      active: !stopped,
      wpm,
      fillers,
      elapsedSec,
      speakingPct,
      pace,
      lastSnippet: combined.slice(-42),
    });
  };

  rec.onresult = (ev) => {
    const now = Date.now();
    if (lastResultMs > 0 && now - lastResultMs < 2400) {
      activeMs += now - lastResultMs;
    } else {
      activeMs += 450;
    }
    lastResultMs = now;

    let finals = '';
    let interims = '';
    for (let i = 0; i < ev.results.length; i += 1) {
      const res = ev.results[i];
      const seg = res[0]?.transcript ?? '';
      if (res.isFinal) finals += `${seg} `;
      else interims += `${seg} `;
    }
    finalText = finals;
    interimText = interims;
    emit();
  };

  rec.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      stopped = true;
      onUnsupportedOrError('denied');
    }
  };

  rec.onend = () => {
    if (!stopped) {
      try {
        rec.start();
      } catch {
        // Ignore restart race when stopping.
      }
    }
  };

  try {
    rec.start();
  } catch {
    onUnsupportedOrError('error');
    return () => {};
  }

  const timer = window.setInterval(() => {
    if (!stopped) emit();
  }, 1000);
  emit();

  return () => {
    stopped = true;
    window.clearInterval(timer);
    try {
      rec.stop();
    } catch {
      // Ignore already stopped recognizer.
    }
  };
}
