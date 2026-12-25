# 鑑定眼 Appraisal Eye

A deep-blue translucent hologram web app inspired by *轉生貴族憑鑑定技能扭轉人生* (*As a Reincarnated Aristocrat, I'll Use My Appraisal Skill to Rise in the World*).

Built as a **fun live-camera prototype** with a clean `AppraisalProvider` data boundary so future versions can plug in real data (CV, GitHub, team skill matrix, or assessment quizzes) without touching the tracking or HUD layer.

> **Live HTTPS Demo (GitHub Pages):** https://hercules03.github.io/kantei-eye/

> **Privacy & Honesty Note:** Face detection (via MediaPipe Tasks Vision) runs **100% locally in your browser** solely to anchor the floating HUD. This app does **not** infer real personality, intellect, or ambition from a person's face.

## Features (v0.2)

- **Multi-Face Tap-to-Switch & Appraisal SFX:** Detects up to 4 faces simultaneously with ephemeral slot tracking — tap any secondary reticle to switch focus (each slot keeps its own appraisal card), paired with synthesized Web Audio API lock-on, reroll, and capture chimes (mute toggle in top bar).
- **Live Face-Anchored Hologram HUD:** Uses `getUserMedia` + MediaPipe `FaceDetector` (`VIDEO` mode + `requestAnimationFrame`) with EMA smoothing and compact expandable mobile HUD (2×2 mini bars by default so faces stay unobstructed).
- **Current vs. Max Potential Bars:** Solid cyan bar shows current level; translucent glowing extension shows max potential (`54 / 96`).
- **Humorous Ambition / Risk Tags:** Playful office/startup betrayal risk badges (e.g. 「下份人工加 15% 即刻過檔」).
- **4 Data Modes (Swappable Boundary):**
  - **Reroll (再鑑定):** Generate randomized fun profiles on demand.
  - **Presets (預設角色):** Curated archetypes for quick demos.
  - **Mini-Quiz (4題測驗):** Generate a stat card from 4 quick answers.
  - **Import JSON (匯入):** Paste/edit/export any `AppraisalProfile` JSON to preview future real-data integrations.
- **Demo Mode (演示模式):** Test and showcase the animated HUD without camera access.
- **CV / LinkedIn Text & GitHub Parser:** Paste resume/bio text locally (zero API key, keyword rubric with transparent signal badges) or enter a public GitHub username to fetch repos/stars/followers/languages into an `AppraisalProfile`.
- **One-Tap Synth Hologram Card PNG Export (`1080×1350`):** Composites the live camera frame (or demo grid) + face reticle + full hologram card directly via Canvas 2D, with native Web Share API support on mobile and PNG download fallback.
- **Bilingual Switch (`繁中 / EN` ↔ `日本語`):** One-tap top-bar toggle switches all UI chrome, presets, randomizer taglines, and the 4-question quiz into anime-authentic Japanese (`統率・武勇・知略・政治・野心・歩兵/騎兵/弓兵/魔法兵`).
- **Mobile-Ready:** Supports front/rear camera switching, safe-area insets, `100dvh`, touch-optimized controls, and HTTPS dev mode for LAN phone testing.

## Quick Start

```bash
npm install
npm run dev
```

### Testing on a Phone (Camera requires HTTPS)

```bash
npm run dev:mobile
```

Open the printed `https://<your-lan-ip>:5173` URL on your phone (accept the local self-signed dev certificate warning once).

## Future Real-Data Boundary

All HUD rendering consumes the `AppraisalProfile` schema in `src/data/types.ts`. Implement new providers inside `src/data/providers.ts` (for example, resume rubric parser, GitHub stats mapper, or team skill survey adapter) to turn the prototype into a utility tool without modifying the camera or overlay components.
