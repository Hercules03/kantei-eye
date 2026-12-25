import { UI_TEXT, type Locale } from '../i18n/locale';
import { getAmbitionBadge, getRank } from '../data/providers';
import type { AppraisalProfile, StatKey } from '../data/types';

export type LlmProvider = 'gemini' | 'openai';

export interface LlmConfig {
  provider: LlmProvider;
  apiKey: string;
  model: string;
}

export const LLM_CFG_STORAGE_KEY = 'kantei-eye-llm-cfg';

export function loadLlmConfig(): LlmConfig {
  const fallback: LlmConfig = { provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(LLM_CFG_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LlmConfig>;
    const provider: LlmProvider = parsed.provider === 'openai' ? 'openai' : 'gemini';
    return {
      provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model:
        typeof parsed.model === 'string' && parsed.model.trim()
          ? parsed.model
          : provider === 'openai'
            ? 'gpt-4o-mini'
            : 'gemini-2.5-flash',
    };
  } catch {
    return fallback;
  }
}

export function saveLlmConfig(cfg: LlmConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LLM_CFG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors.
  }
}

export function clearLlmConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LLM_CFG_STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

/**
 * Bring-Your-Own-Key browser-side parser using Gemini or OpenAI directly.
 * Never routes through a backend server; key stays exclusively in local browser storage.
 */
export async function analyzeWithByokLlm(
  cfg: LlmConfig,
  rawText: string,
  locale: Locale,
): Promise<{ profile?: AppraisalProfile; error?: string }> {
  const ui = UI_TEXT[locale];
  const key = cfg.apiKey.trim();
  const text = rawText.trim();
  if (!key) return { error: ui.aiMissingKey };
  if (text.length < 16) return { error: ui.importTextTooShort };

  const langNote = locale === 'ja' ? 'Japanese (日本語)' : 'Traditional Chinese + English mix';
  const prompt = [
    `Analyze the following resume/profile text and output ONLY valid JSON (no markdown fences) matching:`,
    `{"name":string,"titleZh":string,"titleEn":string,"leadership":{"current":0-100,"max":0-100},"valor":{"current":0-100,"max":0-100},"intellect":{"current":0-100,"max":0-100},"politics":{"current":0-100,"max":0-100},"ambition":0-100,"ambitionTagline":string,"traitName":string,"traitEn":string,"traitDesc":string,"signals":string[],"interviewQuestions":string[]}`,
    `Write titleZh, ambitionTagline (witty & professional), traitName, traitDesc, and 3 tailored interviewQuestions in ${langNote}.`,
    `Profile text:\n"""\n${text.slice(0, 6000)}\n"""`,
  ].join('\n');

  let content = '';
  try {
    if (cfg.provider === 'gemini') {
      const model = cfg.model.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        }),
      });
      if (!res.ok) return { error: `${ui.aiRequestErr} (HTTP ${res.status})` };
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      content = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } else {
      const model = cfg.model.trim() || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!res.ok) return { error: `${ui.aiRequestErr} (HTTP ${res.status})` };
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      content = json.choices?.[0]?.message?.content ?? '';
    }
  } catch {
    return { error: ui.aiRequestErr };
  }

  let parsed: Record<string, unknown>;
  try {
    const cleaned = content.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    return { error: ui.aiParseErr };
  }

  const readStat = (k: StatKey) => {
    const raw = parsed[k] as Record<string, unknown> | undefined;
    const current = clamp(raw?.current, 20, 96, 58);
    const max = clamp(raw?.max, current, 99, Math.min(99, current + 16));
    return { current, max };
  };

  const stats: Record<StatKey, { current: number; max: number }> = {
    leadership: readStat('leadership'),
    valor: readStat('valor'),
    intellect: readStat('intellect'),
    politics: readStat('politics'),
  };

  const amb = clamp(parsed.ambition, 10, 98, 55);
  const badge = getAmbitionBadge(amb, locale);
  const labels = ui.aptitudeLabels;

  return {
    profile: {
      id: `ai-${Date.now().toString(36)}`,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'AI Profile',
      titleZh: typeof parsed.titleZh === 'string' ? parsed.titleZh : ui.sourceLabels.ai,
      titleEn: typeof parsed.titleEn === 'string' ? parsed.titleEn : 'AI Evaluated',
      source: 'ai',
      sourceLabel: ui.sourceLabels.ai,
      signals: Array.isArray(parsed.signals)
        ? parsed.signals.filter((s): s is string => typeof s === 'string').slice(0, 6)
        : undefined,
      actionPlan: Array.isArray(parsed.interviewQuestions)
        ? parsed.interviewQuestions.filter((s): s is string => typeof s === 'string').slice(0, 4)
        : undefined,
      stats,
      ambition: {
        score: amb,
        tagline:
          typeof parsed.ambitionTagline === 'string' && parsed.ambitionTagline.trim()
            ? parsed.ambitionTagline
            : '「AI 解析完成」',
        badgeLabelZh: badge.zh,
        badgeLabelEn: badge.en,
      },
      aptitudes: [
        { key: 'infantry', labelZh: labels.infantry.main, labelEn: labels.infantry.en, rank: getRank(stats.valor.max) },
        { key: 'cavalry', labelZh: labels.cavalry.main, labelEn: labels.cavalry.en, rank: getRank(stats.leadership.max) },
        { key: 'archer', labelZh: labels.archer.main, labelEn: labels.archer.en, rank: getRank(stats.politics.max) },
        { key: 'magic', labelZh: labels.magic.main, labelEn: labels.magic.en, rank: getRank(stats.intellect.max) },
      ],
      rareTrait: {
        nameZh: typeof parsed.traitName === 'string' ? parsed.traitName : 'AI 洞察',
        nameEn: typeof parsed.traitEn === 'string' ? parsed.traitEn : 'AI Insight',
        tier: 'S',
        description: typeof parsed.traitDesc === 'string' ? parsed.traitDesc : '',
      },
      updatedAt: new Date().toISOString(),
    },
  };
}
