import { getOverallRank, getRank } from '../data/providers';
import { STAT_META, type AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

/**
 * Generates a ready-to-paste GitHub Profile README Markdown snippet.
 */
export function buildMarkdownBio(profile: AppraisalProfile, locale: Locale): string {
  const ui = UI_TEXT[locale];
  const overall = getOverallRank(profile);
  const rows = STAT_META.map(({ key }) => {
    const { current, max } = profile.stats[key];
    const label = ui.statLabels[key];
    const rank = getRank(max);
    return `| ${label.main} ${label.en} | **${current} / ${max}** | \`${rank}\` |`;
  }).join('\n');

  const apts = profile.aptitudes.map((a) => `${a.labelZh} \`${a.rank}\``).join(' · ');
  const heading =
    locale === 'ja'
      ? `### ◈ KANTEI // EYE TELEMETRY：${profile.name}（${overall === 'S' ? 'APEX' : overall === 'A' ? 'PRIME' : overall}）`
      : `### ◈ KANTEI // EYE TELEMETRY：${profile.name}（${overall === 'S' ? 'APEX' : overall === 'A' ? 'PRIME' : overall}）`;

  return [
    heading,
    `> **${profile.titleZh}** // ${profile.titleEn}`,
    '',
    `| Vector | Current / Projected | Tier |`,
    `| :--- | :---: | :---: |`,
    rows,
    '',
    `- **${ui.ambitionLabel}:** ${profile.ambition.score}% — ${profile.ambition.badgeLabelZh}`,
    `  ${profile.ambition.tagline}`,
    `- **${ui.aptitudeAria}:** ${apts}`,
    `- **◆ ${profile.rareTrait.nameZh} (${profile.rareTrait.tier}):** ${profile.rareTrait.description}`,
    '',
    `<sub>Scanned via [KANTEI // EYE](https://hercules03.github.io/kantei-eye/)</sub>`,
  ].join('\n');
}

/**
 * Generates a concise sharp LinkedIn / social intro blurb.
 */
export function buildLinkedInBlurb(profile: AppraisalProfile, locale: Locale): string {
  const overall = getOverallRank(profile);
  const top = (Object.entries(profile.stats) as Array<[keyof typeof profile.stats, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  )[0];
  const topLabel = UI_TEXT[locale].statLabels[top[0]].main;
  const tier = overall === 'S' ? 'APEX' : overall === 'A' ? 'PRIME' : overall;

  if (locale === 'ja') {
    return `[KANTEI // EYE] ${profile.name}（${tier}）— ${profile.titleZh}。最大出力は ${topLabel}（${top[1].current}/${top[1].max}）、固有シグナル「${profile.rareTrait.nameZh}」。DRIFT ${profile.ambition.score}%：${profile.ambition.tagline}`;
  }
  return `[KANTEI // EYE] ${profile.name}（${tier}）— ${profile.titleZh}。主力向量係 ${topLabel}（${top[1].current}/${top[1].max}），核心訊號「${profile.rareTrait.nameZh}」。DRIFT ${profile.ambition.score}%：${profile.ambition.tagline}`;
}
