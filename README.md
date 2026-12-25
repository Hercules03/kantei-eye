# KANTEI // EYE

Spatial operator telemetry HUD for the browser — live 3D facial wireframe & pose axes, voice & hand-gesture controls, local CV/PDF/JD×CV/GitHub parsing, and high-DPI hologram card export.

> **Live HTTPS App (GitHub Pages):** https://hercules03.github.io/kantei-eye/

> **Privacy & Honesty:** All computer-vision processing (`FaceDetector`, `FaceLandmarker`, `HandLandmarker`, `jsQR`, `pdf.js`) runs **100% locally in your browser**. Face geometry anchors visual optics and optional reactive pose/expression filters only — never innate personality or talent scoring.

## Capabilities

- **3D Biometric Wireframe + Head Pose Optics:** Renders a subtle 478-point mesh, iris tracking crosshairs, XYZ pose axes (`Yaw / Pitch / Roll`), and relative optical distance (`DIST`) on a high-DPI canvas, preceded by a short optics calibration sequence.
- **Voice Command HUD (Web Speech API):** Opt-in hands-free triggers (`"scan"`, `"capture"`, `"next"`, `"mesh"`, `"index"`, plus ZH/JA equivalents).
- **Hand-Gesture Control (`HandLandmarker`):** Lazy-loaded opt-in **Pinch** (switch target) and **Open Palm Hold** (snapshot PNG export) with live hand skeleton rendering.
- **Multi-Face Tap-to-Switch & Audio Telemetry:** Ephemeral tracking for up to 4 live faces (or 8 in uploaded photos) with synthesized Web Audio lock-on, scan, and shutter tones.
- **Real Data Adapters:** Local **PDF/CV**, **JD × CV Fit + Action Plan**, **Public GitHub Stats**, **Team CSV Batch Import + 4-Axis Radar**, **Interview Scorecard (1–5 → Markdown)**, **Optional BYOK AI Parser (Gemini / OpenAI)**, and **JSON Schema Import/Export**.
- **Sharing & PWA:** `1080×1350` Canvas 2D PNG card export, zero-backend `#card=` QR links, standard **vCard** contact QR (`.vcf`), live camera **QR Badge Scanner** (`jsQR`), Markdown/LinkedIn bio export, and installable full-screen PWA.
- **Bilingual Switch:** `繁中 / EN` ↔ `日本語`.

## Quick Start

```bash
npm install
npm run dev          # Desktop: http://localhost:5173
npm run dev:mobile   # Phone LAN HTTPS
```
