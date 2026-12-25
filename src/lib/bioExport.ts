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
      ? `### 👁️ 鑑定スキルステータス：${profile.name}（総合潜在 \`${overall}\`）`
      : `### 👁️ 鑑定眼能力卡：${profile.name}（綜合潛力 \`${overall}\`）`;

  return [
    heading,
    `> **${profile.titleZh}** (${profile.titleEn})`,
    '',
    `| Stat | Current / Max | Rank |`,
    `| :--- | :---: | :---: |`,
    rows,
    '',
    `- **${ui.ambitionLabel}:** ${profile.ambition.score}% — ${profile.ambition.badgeLabelZh}`,
    `  ${profile.ambition.tagline}`,
    `- **${ui.aptitudeAria}:** ${apts}`,
    `- **✦ ${profile.rareTrait.nameZh} (${profile.rareTrait.tier}):** ${profile.rareTrait.description}`,
    '',
    `<sub>Generated with [kantei-eye](https://hercules03.github.io/kantei-eye/)</sub>`,
  ].join('\n');
}

/**
 * Generates a concise humorous LinkedIn / social intro blurb.
 */
export function buildLinkedInBlurb(profile: AppraisalProfile, locale: Locale): string {
  const overall = getOverallRank(profile);
  const top = (Object.entries(profile.stats) as Array<[keyof typeof profile.stats, { current: number; max: number }]>).sort(
    (a, b) => b[1].max - a[1].max,
  )[0];
  const topLabel = UI_TEXT[locale].statLabels[top[0]].main;

  if (locale === 'ja') {
    return `【異世界鑑定結果】${profile.name}（総合潜在 ${overall}）— 「${profile.titleZh}」。最大の武器は ${topLabel}（${top[1].current}/${top[1].max}）、レア特性は「${profile.rareTrait.nameZh}」。野心度 ${profile.ambition.score}%：${profile.ambition.tagline}`;
  }
  return `【異世界鑑定結果】${profile.name}（綜合潛力 ${overall}）— 「${profile.titleZh}」。最強屬性係 ${topLabel}（${top[1].current}/${top[1].max}），稀有特性「${profile.rareTrait.nameZh}」。野心指數 ${profile.ambition.score}%：${profile.ambition.tagline}`;
}
