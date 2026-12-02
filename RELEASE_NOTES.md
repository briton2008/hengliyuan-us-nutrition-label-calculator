# Hengliyuan US Nutrition Label Calculator v2.0.0

Major v2.0 release aligning the standalone open-source distribution with the Hengliyuan v2.0 web suite.

## Highlights

- 21 CFR 101.9 rounding & %DV rules including FDA allulose calorie (0.4 kcal/g) and added-sugar exclusion guidance.
- Built-in Recipe Builder with sweetener reference library, automated FDA nutrient-claim checks (Zero Calorie, Sugar Free, Reduced Sugar), and Standard/Simplified/Tabular formats.
- Side-by-side base vs revised comparison, vector SVG + JSON/CSV downloads, and incoming handoffs from Blend Cost & Sugar Replacement.
- Unified Hengliyuan v2.0 design system, mobile sticky result summary bar, JSON/CSV local project persistence, and cross-tool workflow handoffs.
- Upgraded standalone shell with 7-tool suite switcher, EN / 中文 toggle, interactive inquiry summary dialog, and offline PWA support (`manifest.webmanifest` + `sw.js`).
- Verified locally with unit tests, release security/provenance gate, production Vite build, and headless Chromium QA across desktop (1440px) and mobile (390px).
