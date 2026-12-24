<div align="center">

# AI Conversation Index — ChatGPT & Gemini Sidebar TOC & Navigator

**AI 对话索引 · ChatGPT & Gemini 侧边栏提问目录、书签筛选、消息计数、全文搜索与历史补载导航插件**

[![Release](https://img.shields.io/github/v/release/Chanda666/AI_Conversation_Index?style=flat-square&color=2563eb)](https://github.com/Chanda666/AI_Conversation_Index/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](#install)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-16a34a?style=flat-square)](#architecture)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local--Only-0f766e?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

[Download v1.2.0 ZIP](https://github.com/Chanda666/AI_Conversation_Index/releases/latest) · [Changelog](./CHANGELOG.md) · [Test Report](./TEST_REPORT.md) · [Report Issue](https://github.com/Chanda666/AI_Conversation_Index/issues)

</div>

---

## Overview / 项目简介

**AI Conversation Index** is a lightweight, **100% local Chrome / Chromium Manifest V3 extension** that adds a clean sidebar **Table of Contents (TOC), prompt bookmarks & bookmark-only filter, message counter, instant search, and jump-to-message navigator** to **ChatGPT** (`chatgpt.com`, `chat.openai.com`) and **Google Gemini** (`gemini.google.com`).

Unlike naive DOM scrapers that break on long chats, it is engineered specifically for **paginated history loading** and **virtualized DOM lists** — silently indexing loaded messages without interrupting your reading, and offering time-budgeted **resumable history backfilling** with multi-key identity deduplication.

> 一款纯本地运行的 Chrome / Chromium **Manifest V3** 扩展（当前版本 **`v1.2.0`**）：专为 **ChatGPT** 与 **Gemini** 长对话打造侧边栏提问目录、提问书签与「仅看书签」筛选、实时消息计数、关键词检索与精准跳转。原生适配新版历史分页与虚拟列表卸载，无需编译、无需 API Key、零外部依赖、零数据上传。

---

## Why Use It? / 解决什么痛点？

- **Lost in 50–100+ turn AI chats?** Jump directly to `Q1`, `Q2`, … or search across every indexed prompt and AI response preview in one click.
- **ChatGPT / Gemini unmounts older messages from DOM?** Tracks coordinates and topological order across overlapping windows so clicking an unmounted prompt automatically scrolls back and locates it accurately.
- **Duplicate prompts when ChatGPT re-renders?** `v1.1.0` uses multi-key identity reconciliation (message ID, turn ID, search-unit ID + positional & neighbor anchors) — eliminating false duplicates while preserving genuinely repeated questions.
- **Lag from aggressive auto-scrolling extensions?** Opens silently by default without hijacking your scroll position; manual history backfill is strictly time-budgeted (**25s**) with **resumable checkpoints**.

---

## What's New in `v1.2.0` / 版本更新亮点

- **Prompt Bookmarks (`提问书签`)**: Toggle a bookmark on any user prompt in **All Prompts (`全部提问`)** or **All Messages (`全部消息`)** without interrupting scroll position; bookmarked rows display a warm amber indicator and filled ribbon icon in both light and dark themes.
- **Bookmarks-Only Filter (`仅看书签`)**: Switch to the new **仅看书签** tab (with live count badge) to focus strictly on bookmarked prompts while keeping their original `Q#` numbers, instant search, and jump navigation.
- **Privacy-Preserving Local Persistence**: Saves bookmarks per conversation via `chrome.storage.local` using only stable message IDs and non-reversible 64-bit hashes — **zero conversation plaintext is stored**, bookmarks survive page reloads and rescans, identical repeated prompts remain independently bookmarkable, and unloaded historical bookmarks prompt you to click **补载历史** to recover them.

### Earlier `v1.0.0 → v1.1.0` Scan Engine Highlights

| Feature / 功能 | `v1.0.0` | `v1.1.0` (Latest) |
| --- | --- | --- |
| **Message Deduplication / 消息去重** | Single ID | **Multi-ID + position + neighbor context reconciliation** |
| **Genuine Repeated Prompts / 真实同文提问** | Preserved | Preserved (different real IDs are never merged) |
| **Manual Scan Budget / 单次手动扫描上限** | 15 min | **25 seconds** (up to 90 segmented windows) |
| **Auto Scan on Open / 打开对话自动扫描** | Forced (15 min) | **Silent by default**; optional **8-second** quick backfill |
| **Slow/Stuck Loading / 网页持续加载** | Repeated retries | **Auto-pause after ~5.5s** of continuous busy state |
| **Resume & Stop / 断点续扫与手动停止** | Restart from scratch | **Preserves index & checkpoint** — click "继续补扫" to continue |
| **Page Performance / 页面性能** | Repeated extraction | **Text caching** (invalidated on DOM mutation) + lower redraw rate |

> **Core design shift**: If all messages are already mounted in the page, no screen-by-screen scrolling is performed; active backfilling only runs when older history is unloaded or virtualized.  
> Full release notes: [CHANGELOG.md](./CHANGELOG.md).

---

<a id="install"></a>

## Quick Install / 30 秒安装与更新

No build step, no Node.js required, no API key needed.

1. **Download**:
   - **Recommended**: Download `AI_Conversation_Index_v1.2.0.zip` from [**GitHub Releases**](https://github.com/Chanda666/AI_Conversation_Index/releases/latest) and unzip it.
   - **Or clone**:
     ```bash
     git clone https://github.com/Chanda666/AI_Conversation_Index.git
     ```
2. Open `chrome://extensions/` in Chrome, Edge, Arc, Brave, or any Chromium browser.
3. *(Upgrading from an older version?)* Click the extension's refresh button if loaded from the same folder, or remove the old version first before loading the new folder.
4. Enable **Developer mode (开发者模式)** → click **Load unpacked (加载已解压的扩展程序)** → select the `AI_Conversation_Index` folder containing `manifest.json`.
5. Confirm version **`1.2.0`**, then hard-refresh your ChatGPT / Gemini tab (`Cmd + Shift + R` on macOS, `Ctrl + Shift + R` on Windows/Linux).

---

## Usage / 使用说明

- **Silent Initial Index**: Opening a conversation silently indexes currently mounted messages without moving your viewport.
- **Three Views & Counter**: Displays indexed counts (`Total / Prompts / AI Replies`), **All Prompts (`全部提问`)** with expandable long questions, **All Messages (`全部消息`)** with ~600-char AI response previews, and **Bookmarks Only (`仅看书签`)** with live bookmark badge, plus instant keyword search & jump navigation.
- **Prompt Bookmarks**: Click the bookmark ribbon on the right side of any user prompt to mark or unmark it. Bookmarks persist locally per conversation across page reloads and rescans; if a long chat has unloaded historical bookmarks after refresh, a tip banner guides you to click **补载历史** to recover them.
- **Resumable History Backfill (`补载历史` / `继续补扫`)**: Click **补载历史** to fetch unloaded history within a 25-second budget. If paused by timeout, slow loading, or clicking **停止**, your progress and checkpoint are preserved — click **继续补扫** to pick up where it left off.
- **Optional 8s Auto-Backfill**: Toggle **打开对话时快速补载（8 秒）** at the bottom of the panel if you want brief automatic backfilling when switching chats (resets to off on page reload).
- **Quick Controls**: Click **最新** to jump to the bottom, `-` or the toolbar popup icon to collapse/expand the sidebar, or refresh the tab to reset memory state cleanly.

---

<a id="architecture"></a>

## Architecture & Project Structure / 项目结构与原理

```text
AI_Conversation_Index/
├── manifest.json         # Chrome Manifest V3 config (v1.2.0, local storage permission)
├── index-core.js         # Multi-key identity dedup, BookmarkStore reconciliation & topological ordering
├── content.js            # ChatGPT/Gemini DOM adapters, silent scan, resumable backfill, bookmarks & sidebar UI
├── popup.html / popup.js # Toolbar extension popup toggle
├── icons/                # Extension icons (16 / 32 / 48 / 128 px)
├── tests/
│   ├── core.test.cjs     # 19 unit tests for dedup, bookmarks, streaming & ordering (Node.js)
│   └── browser_test.py   # 6 Chromium + Playwright page-level regression tests
├── TEST_REPORT.md        # Detailed regression report
├── CHANGELOG.md          # Version history
└── LICENSE               # MIT License
```

1. **Multi-key Identity Reconciliation**: Tracks all available stable aliases (message ID, turn ID, search-unit ID) and reconciles weak nodes via content, position, and neighbor anchors without merging genuinely distinct prompts.
2. **Cross-Platform DOM & Scroll Support**: Supports ChatGPT forward/reverse scroll containers, modern bubble/turn/search nodes, legacy `role`/`turn` attributes, and Gemini `user-query` / `model-response` nodes.
3. **Performance & Throttling**: Skips already-captured contiguous ranges, caches extracted text with DOM-mutation invalidation, and auto-pauses when the host page remains busy.

---

## Regression Tests / 回归测试结果

Verified with **19 core unit tests** (dedup + bookmark reconciliation), headless Chrome E2E UI verification, and **6 Chromium + Playwright browser simulations** (full details in [TEST_REPORT.md](./TEST_REPORT.md)):

| Test Scenario / 测试项目 | Result / 结果 |
| --- | --- |
| Repeated DOM re-renders of the same message | Pass (0 duplicates) |
| Two genuine identical prompts with distinct IDs | Pass (both preserved) |
| Message ID / identity type transitions | Pass |
| ChatGPT paginated + virtualized scroll (forward & reverse) | 46 / 46 messages |
| Gemini paginated history | 46 / 46 messages |
| Perpetually busy loading spinner | Auto-paused safely |
| Manual stop + checkpoint resume | Pass |
| 80-turn long virtualized chat resumable scan | 160 / 160 messages |
| Jump-to-prompt on unmounted history | Pass |
| Prompt bookmark toggle, `仅看书签` filter, reload persistence & unloaded recovery | Pass |

```bash
# Run 19 core unit tests (Node.js)
node tests/core.test.cjs

# Run 6 Chromium page-level regression tests (Python + Playwright)
python3 tests/browser_test.py
```

---

<a id="privacy"></a>

## Privacy & Limitations / 隐私与边界说明

- **100% Local & Private**: Matches only `chatgpt.com`, `chat.openai.com`, and `gemini.google.com`. Makes **zero network requests**, never reads tokens/cookies, never uploads or stores conversation plaintext (bookmarks persist only opaque message IDs and non-reversible 64-bit text hashes in `chrome.storage.local`), and has zero telemetry or external libraries.
- **Counting Boundary**: Counts visible user prompts and AI replies on the active branch (excludes system prompts, hidden reasoning, tool calls, and unselected branches).
- **Current Limitation**: Automated tests run against local Chromium DOM simulations (no live logged-in account scraping). If you encounter an edge case on a live ChatGPT/Gemini layout update, please [open an issue](https://github.com/Chanda666/AI_Conversation_Index/issues) with the platform, extension version, and status screenshot (no credentials or private chat content needed).

---

## Contributing & Support

If this extension helps you navigate long ChatGPT or Gemini threads more smoothly, consider giving the repo a **Star**! Issues and PRs for new DOM layouts or platform support are welcome.

Licensed under the [MIT License](./LICENSE).
