# 鑑定眼 Appraisal Eye

A deep-blue translucent hologram web app inspired by *轉生貴族憑鑑定技能扭轉人生* (*As a Reincarnated Aristocrat, I'll Use My Appraisal Skill to Rise in the World*).

Built as a **fun live-camera prototype** with a clean `AppraisalProvider` data boundary so future versions can plug in real data (CV, GitHub, team skill matrix, or assessment quizzes) without touching the tracking or HUD layer.

> **Live HTTPS Demo (GitHub Pages):** https://hercules03.github.io/kantei-eye/

> **Privacy & Honesty Note:** Face detection (via MediaPipe Tasks Vision) runs **100% locally in your browser** solely to anchor the floating HUD. This app does **not** infer real personality, intellect, or ambition from a person's face.

## Features (v0.4)

- **PDF CV Upload & Skill Gap Action Plan:** Lazy-loads `pdfjs-dist` locally in the browser to extract text from resume PDFs right into **CV** or **JD × CV** tabs, producing concrete upgrade steps for missing skills.
- **Team CSV Batch Import & 4-Axis Radar Chart:** Import team skill matrices (EN/ZH/JA headers) into the Roster to inspect Team Peak vs. Team Average and bus-factor gaps via pure SVG radar.
- **Interview Scorecard (1–5 Rubric):** Score candidates quickly inside **名冊 → 評分表** and copy Notion/Jira/Plane-ready Markdown or save straight to the Roster.
- **vCard Business Card QR + Live Conference QR Badge Scanner:** Toggle between `#card=` Appraisal QR and standard `BEGIN:VCARD` contact QR (with `.vcf` download); live camera **掃 QR 證** pill scans shared badges via pure-JS `jsQR` (works on iPhone Safari, zero face recognition).
- **Optional BYOK AI Parser (`AI (BYOK)`):** Bring your own Gemini or OpenAI API key (stored solely in local browser storage, direct browser call) to evaluate messy resumes/READMEs and generate 3 tailored interview questions.
- **Live Expression Buff AR Filter (`FaceLandmarker`):** Lazy-loaded opt-in camera filter reacting playfully to smiles, jaw-open, brows, wink, and neutral poses (non-destructive overlay).
- **PWA Installable**, **Multi-Face Tap-to-Switch**, **Web Audio SFX**, **SSR/SR Rarity Effects**, **Duo Compare**, **PNG Card Export (`1080×1350`)**, **GitHub/Bio Markdown Export**, and **`繁中 / EN` ↔ `日本語`**.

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
