# 鑑定眼 Appraisal Eye

A deep-blue translucent hologram web app inspired by *轉生貴族憑鑑定技能扭轉人生* (*As a Reincarnated Aristocrat, I'll Use My Appraisal Skill to Rise in the World*).

Built as a **fun live-camera prototype** with a clean `AppraisalProvider` data boundary so future versions can plug in real data (CV, GitHub, team skill matrix, or assessment quizzes) without touching the tracking or HUD layer.

> **Live HTTPS Demo (GitHub Pages):** https://hercules03.github.io/kantei-eye/

> **Privacy & Honesty Note:** Face detection (via MediaPipe Tasks Vision) runs **100% locally in your browser** solely to anchor the floating HUD. This app does **not** infer real personality, intellect, or ambition from a person's face.

## Features (v0.3)

- **PWA Installable (`manifest.webmanifest` + Service Worker + Icons):** Add to Home Screen on iPhone/Android for full-screen standalone AR framing without the browser URL bar.
- **Multi-Face Tap-to-Switch & Appraisal SFX:** Detects up to 4 faces in live camera (or up to 8 in uploaded photos) with ephemeral slot tracking — tap any secondary reticle to switch focus, paired with Web Audio API lock-on / reroll / shutter chimes.
- **Static Photo Upload Appraisal:** Upload any group or portrait photo to detect faces locally (`IMAGE` mode), appraise each person, and export a real-photo hologram PNG.
- **SR / SSR Rarity Polish & Haptics:** Overall `S` cards trigger gold shimmer frames and subtle vibration patterns on supported phones; overall `A` gets radiant cyan SR framing.
- **Share Link & Offline QR Code:** Zero-backend `#card=...` URL hash encoding with offline QR generation (`qrcode`) so friends can open your exact card instantly.
- **Retainer Roster & Duo Compare:** Save retainers to `localStorage` with 4-axis team coverage & gap callouts; compare any two cards for Synergy %, role pairing, and betrayal-risk delta.
- **CV / LinkedIn, JD × CV Match, GitHub Parser & Bio Export:** Parse resume text, compare JD vs CV skill gaps, fetch public GitHub stats, and export GitHub README Markdown + LinkedIn intro blurbs.
- **One-Tap Synth Hologram Card PNG Export (`1080×1350`):** Canvas 2D compositor supporting live camera, uploaded photos, and Demo grid, with mobile Web Share API and PNG download.
- **Bilingual Switch (`繁中 / EN` ↔ `日本語`)** and compact expandable mobile HUD (2×2 mini bars by default so faces stay unobstructed).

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
