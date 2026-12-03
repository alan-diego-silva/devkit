# Jellykit i18n · 多语言纯浏览器离线工具箱

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-b8f34a?style=for-the-badge&logo=githubpages&logoColor=111)](https://paipiange.github.io/jellykit-i18n/)
[![License: MIT](https://img.shields.io/badge/License-MIT-ffd84d?style=for-the-badge)](./LICENSE)
[![Deploy to GitHub Pages](https://github.com/paipiange/jellykit-i18n/actions/workflows/deploy.yml/badge.svg)](https://github.com/paipiange/jellykit-i18n/actions/workflows/deploy.yml)

> Inspired by [jellykit.site](https://jellykit.site/) — 复刻暖纸新粗野主义视觉风格，内置 **8 国语言**（简体中文 / English / 日本語 / 한국어 / Tiếng Việt / العربية [RTL] / Español / Português）完整切换与可扩展多语言架构，所有计算均在浏览器本地完成，零上传、免登录。

- **在线体验 / Live Preview**：https://paipiange.github.io/jellykit-i18n/
- **开源仓库 / Repository**：https://github.com/paipiange/jellykit-i18n

## 界面预览 / Screenshots

### 简体中文 · 暖纸浅色模式 (Light Mode · ZH-CN)

![Jellykit i18n 简体中文浅色预览](./docs/preview-zh-light.png)

### English · 炭黑深色模式 (Dark Mode · EN)

![Jellykit i18n English Dark Preview](./docs/preview-en-dark.png)

## 特性亮点 / Features

- **100% 本地处理 / Zero Uploads**：图片压缩裁剪、PDF 合并拆分旋转、ZIP 打包解压、AES-256-GCM 加密、文件哈希与十六进制检查全部运行在浏览器内存中。
- **完整多语言 i18n 架构 / Multilingual Ready (8 Languages + RTL)**：
  - 内置 8 种语言：简体中文 (`zh-CN`)、English (`en`)、日本語 (`ja`)、한국어 (`ko`)、Tiếng Việt (`vi`)、العربية (`ar`，自动切换 `dir="rtl"` 右到左排版)、Español (`es`)、Português (`pt`)。
  - 顶栏下拉菜单一键切换，自动识别浏览器语言并记忆偏好，同步更新 `<html lang>`、`dir` 与页面标题。
  - `Ctrl + K` 全局快捷搜索支持**全语种跨语言检索**（无论当前处于哪种界面语言，输入任意支持语种的关键词都能命中工具）。
  - 扩展更多语种只需在 `src/i18n/locales/` 新增一份语言包并注册到 `src/i18n/index.tsx`。
- **新粗野主义主题 / Neo-Brutalist UI**：还原暖纸浅色 (`#f4f0e8`) 与炭黑深色 (`#101010`) 双主题、硬边阴影按压反馈、9 大分类色标、收藏夹与最近使用记录。
- **按需懒加载 / Code-Split Tools**：33 款工具全部通过 `React.lazy` 按需加载，`pdf-lib` / `jszip` / `qrcode` 独立拆包，首屏轻量流畅。

## 内置工具清单（9 大分类 · 33 款工具）

| 分类 | 内置工具 |
| --- | --- |
| **图像工具 (Images)** | 图片格式转换与压缩、图片缩放与比例裁剪、图片 ↔ Base64 互转、SVG 预览与转 PNG |
| **PDF 工具 (PDF)** | PDF 合并、PDF 拆分与页面提取、PDF 页面旋转、图片转 PDF |
| **开发调试 (Developer)** | JSON 格式化与校验、JWT 解码器、正则表达式测试器、Base64/URL/HTML 编解码、Cron 解析器、Unix 时间戳转换 |
| **数据转换 (Data)** | CSV ↔ JSON、YAML ↔ JSON、BigInt 进制转换器、文本/代码差异对比 (Diff) |
| **文本处理 (Text)** | 字数与词频统计、命名风格转换器、文本行批处理清洗、Markdown 实时预览 |
| **设计配色 (Design)** | 颜色转换与 WCAG 对比度检测、CSS 渐变生成器、CSS 阴影调试器 |
| **安全加密 (Security)** | 强密码生成器、MD5/SHA 哈希校验（文本与文件）、UUID/ULID/NanoID 生成器、AES-256-GCM 加解密 |
| **文件工具 (Files)** | ZIP 压缩与解压查看、文件元信息与魔数十六进制头检查 |
| **实用工具 (Utilities)** | 二维码生成器（PNG/SVG）、常用单位换算器（存储/长度/重量/温度/CSS） |

## 本地开发与构建 / Quick Start

```bash
npm install
npm run dev       # 启动本地开发服务器
npm run test      # 运行纯逻辑单元测试 (Vitest)
npm run build     # TypeScript 类型检查 + 生产构建 (输出到 dist/)
npm run preview   # 预览生产构建产物
```

## 自动部署 / GitHub Pages Deployment

仓库已配置 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，每次推送至 `main` 分支都会自动运行单元测试、执行 Vite 构建并将 `dist/` 部署到 GitHub Pages：

- 在线访问地址：https://paipiange.github.io/jellykit-i18n/

## 如何扩展新语言 / Adding a New Language

1. 复制 `src/i18n/locales/en.ts` 为目标语言文件（例如 `src/i18n/locales/ja.ts`），实现 `LocaleMessages` 接口。
2. 在 `src/i18n/types.ts` 的 `LocaleCode` 联合类型中添加语种代码。
3. 在 `src/i18n/index.tsx` 的 `LOCALES` 与 `SUPPORTED_LOCALES` 中注册即可。

## 如何扩展新工具 / Adding a New Tool

1. 在 `src/tools/<category>/` 新建工具组件（默认导出 React 组件，使用 `useI18n()`）。
2. 在 `src/i18n/locales/zh-CN.ts` 与 `en.ts` 的 `tools` 字段中补充标题、摘要和说明。
3. 在 `src/tools/registry.ts` 的 `TOOLS` 数组中注册 `id`、`category`、`icon`、`keywords` 与 `lazy()` 组件引用。

## 开源协议 / License

本项目基于 [MIT License](./LICENSE) 开源。
