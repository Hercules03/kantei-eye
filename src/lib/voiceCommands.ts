import type { Locale } from '../i18n/locale';

export type VoiceAction = 'scan' | 'capture' | 'next' | 'mesh' | 'index';

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

export function isVoiceSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function matchVoiceCommand(transcript: string): VoiceAction | null {
  const t = transcript.toLowerCase();
  if (/(capture|snap|photo|shot|影相|拍照|快照|撮影|撮って|写真)/.test(t)) return 'capture';
  if (/(next|switch|target|下一個|切換|次|切替)/.test(t)) return 'next';
  if (/(mesh|wireframe|grid|網格|メッシュ)/.test(t)) return 'mesh';
  if (/(index|roster|squad|編隊|名冊|名簿)/.test(t)) return 'index';
  if (/(scan|reroll|lock|鑑定|重測|再鑑定|スキャン|再計測)/.test(t)) return 'scan';
  return null;
}

/**
 * Starts a continuous browser-local Web Speech command listener.
 * Returns a cleanup stop() function.
 */
export function startVoiceCommands(
  locale: Locale,
  onCommand: (action: VoiceAction, phrase: string) => void,
  onError: () => void,
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError();
    return () => {};
  }

  let stopped = false;
  let lastTriggerAt = 0;
  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = locale === 'ja' ? 'ja-JP' : 'en-US';

  recognition.onresult = (event) => {
    const idx = event.results.length - 1;
    const phrase = event.results[idx]?.[0]?.transcript?.trim() ?? '';
    if (!phrase) return;
    const action = matchVoiceCommand(phrase);
    const now = Date.now();
    if (action && now - lastTriggerAt > 900) {
      lastTriggerAt = now;
      onCommand(action, phrase);
    }
  };

  recognition.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      stopped = true;
      onError();
    }
  };

  recognition.onend = () => {
    if (!stopped) {
      try {
        recognition.start();
      } catch {
        // Ignore restart collisions.
      }
    }
  };

  try {
    recognition.start();
  } catch {
    onError();
  }

  return () => {
    stopped = true;
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors.
    }
  };
}
