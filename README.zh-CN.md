# Hengliyuan US Nutrition Label Calculator (v2.0)

[![CI](https://github.com/briton2008/hengliyuan-us-nutrition-label-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/briton2008/hengliyuan-us-nutrition-label-calculator/actions/workflows/ci.yml) [![Pages](https://github.com/briton2008/hengliyuan-us-nutrition-label-calculator/actions/workflows/pages.yml/badge.svg)](https://github.com/briton2008/hengliyuan-us-nutrition-label-calculator/actions/workflows/pages.yml) [![Release](https://img.shields.io/github/v/release/briton2008/hengliyuan-us-nutrition-label-calculator)](https://github.com/briton2008/hengliyuan-us-nutrition-label-calculator/releases) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**[官网正式版](https://heng-li-yuan.com/zh/tools/us-nutrition-label-calculator/) · [GitHub Pages 在线演示](https://briton2008.github.io/hengliyuan-us-nutrition-label-calculator/) · [7 合 1 工具中心](https://heng-li-yuan.com/zh/tools/) · [English](README.md)**

![Hengliyuan US Nutrition Label Calculator](assets/team-cover-en.png)

Preview US FDA 21 CFR 101.9 Nutrition Facts panels (Standard, Simplified, Tabular), compute per-serving values from multi-ingredient recipes, evaluate FDA nutrient claims, and export vector SVG. 全部计算在本地浏览器完成，支持离线 PWA、顶栏 EN / 中文切换、JSON/CSV 导出重载、跨工具数据串联与 A4 企业标准 PDF 打印，无需登录、不上传客户配方。

## v2.0 实机界面截图

| 参数录入与快速预设 | 计算结果与可视化分析 |
| --- | --- |
| ![输入界面](assets/screenshot-workspace.png) | ![结果界面](assets/screenshot-output.png) |

## v2.0 升级亮点

- 21 CFR 101.9 rounding & %DV rules including FDA allulose calorie (0.4 kcal/g) and added-sugar exclusion guidance.
- Built-in Recipe Builder with sweetener reference library, automated FDA nutrient-claim checks (Zero Calorie, Sugar Free, Reduced Sugar), and Standard/Simplified/Tabular formats.
- Side-by-side base vs revised comparison, vector SVG + JSON/CSV downloads, and incoming handoffs from Blend Cost & Sugar Replacement.
- **统一工作流与独立外壳**：顶栏内置 7 工具快速切换器、EN / 中文语言切换、移动端底部悬浮结果条与离线 PWA 缓存。

## 恒利原 7 大开源工具矩阵

| 仓库 | 在线演示 | 用途 |
| --- | --- | --- |
| [Hengliyuan Sweetener Blend Cost Calculator](https://github.com/briton2008/hengliyuan-sweetener-blend-cost-calculator) | [在线体验](https://briton2008.github.io/hengliyuan-sweetener-blend-cost-calculator/) | Sweetener blend cost & sweetness planner |
| [Hengliyuan Sugar Replacement Calculator](https://github.com/briton2008/hengliyuan-sugar-replacement-calculator) | [在线体验](https://briton2008.github.io/hengliyuan-sugar-replacement-calculator/) | Sucrose reduction & carrier balance |
| [Hengliyuan Sample Comparison](https://github.com/briton2008/hengliyuan-sample-comparison) | [在线体验](https://briton2008.github.io/hengliyuan-sample-comparison/) | Blinded tasting & radar scoring |
| [Hengliyuan OEM Configurator](https://github.com/briton2008/hengliyuan-oem-configurator) | [在线体验](https://briton2008.github.io/hengliyuan-oem-configurator/) | Private-label pack & MOQ planner |
| [Hengliyuan Carton Packing Planner](https://github.com/briton2008/hengliyuan-carton-packing-planner) | [在线体验](https://briton2008.github.io/hengliyuan-carton-packing-planner/) | Measured packs to 3D carton plan |
| [Hengliyuan Container Loading Calculator](https://github.com/briton2008/hengliyuan-container-loading-calculator) | [在线体验](https://briton2008.github.io/hengliyuan-container-loading-calculator/) | 3D container & pallet load planner |

## 本地运行与浏览器回归验证

需要 Node.js 22.12+：

```sh
npm ci --ignore-scripts
npm test
npm run check:release
npm run build
npx playwright install chromium
npm run test:browser
```

## 隐私与边界声明

Engineering planning preview only, not regulatory clearance or certified laboratory analysis. Final nutrition panels must verify lab assays and 21 CFR compliance.

所有输入数据仅停留在当前浏览器标签页内存中（跨工具流转仅使用本标签页 `sessionStorage`），无后端存储或追踪脚本；关闭前请导出 JSON、CSV 或打印 PDF 保存记录。
