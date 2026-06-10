# Nestab — Every project, its own nest.

> Save and restore your browser tab workspaces in one click. No more lost sessions, no more tab chaos.

![Version](https://img.shields.io/badge/version-1.2.0-7B72DC?style=flat-square)
![Manifest](https://img.shields.io/badge/Manifest-V3-534AB7?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![Privacy](https://img.shields.io/badge/privacy-100%25%20local-brightgreen?style=flat-square)

---

## What is Nestab?

If you work across multiple projects, research sessions, or client workspaces, you know the pain: 20+ tabs open, switching between contexts means losing everything, Chrome crashes and takes your session with it.

**Nestab** solves this. Name a workspace, save it, close everything. Come back tomorrow and restore it in one click — exactly as you left it.

No account required. No data ever leaves your device.

---

## Features

### Core
- **Save workspaces** — capture all open tabs with a custom name and emoji
- **Smart auto-naming** — suggests a name from your open domains (e.g. `GitHub · Figma · Notion`)
- **Restore anywhere** — open in a new window or replace current tabs
- **Search** — find any workspace instantly by name or domain
- **Pin workspaces** — keep your most-used sessions always on top
- **Duplicate & rename** — inline editing, no modals
- **Drag & drop** — reorder workspaces your way

### Smart UX
- **Crash recovery** — automatic snapshot every 5 minutes, offer to restore if tabs are lost
- **Smart banner** — suggests saving when you have 8+ tabs open and haven't saved recently
- **Auto-save** — optional periodic silent save (15 min / 30 min / 1 hour)

### Sync & Backup (v1.2)
- **Cross-device sync** — optional Chrome account sync
- **Export / Import** — full JSON backup, no lock-in
- **Dark mode** — follows your OS preference automatically

---

## Installation

### From Chrome Web Store
*(Coming soon)*

### Manual (Developer Mode)
1. Download the latest release ZIP from the [Releases](../../releases) page
2. Unzip the file
3. Open Chrome and go to `chrome://extensions`
4. Enable **Developer mode** (top right toggle)
5. Click **Load unpacked** and select the `nestab/` folder
6. The Nestab icon appears in your toolbar — you're ready

---

## Privacy

Nestab is **100% local**. Your data never leaves your browser.

- Zero external servers
- Zero analytics or tracking
- Zero permissions beyond what's strictly needed (`storage`, `tabs`, `alarms`, `windows`)
- No account, no sign-up, no email required

Full details in [PRIVACY.md](./PRIVACY.md).

---

## Project Structure

```
nestab/
├── manifest.json       # Chrome Extension Manifest V3
├── popup.html          # Main popup UI
├── popup.css           # Design system & styles
├── popup.js            # Core logic (save, restore, search, smart UX)
├── background.js       # Service worker (snapshots, auto-save, alarms)
├── settings.html       # Settings page
├── settings.css        # Settings styles
├── settings.js         # Settings logic (sync, export, import)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Platform | Chrome Extension MV3 | Current standard, long-term supported |
| Storage | `chrome.storage.local` / `.sync` | Native, fast, no backend needed |
| Styling | Pure CSS with variables | Zero dependencies, dark mode native |
| Logic | Vanilla JS | No build step, instant load |
| Background | Service Worker | MV3 compliant, minimal memory |

---

## Roadmap

- [x] v1.0 — Core: save, restore, delete, rename, search
- [x] v1.1 — Smart UX: crash recovery, auto-save, smart banner, pin, duplicate
- [x] v1.2 — Sync, export/import, dark mode, drag & drop
- [ ] v2.0 — Tab scheduling, tags, usage stats, session sharing
- [ ] v3.0 — AI-powered workspace clustering and summaries

---

## Support

If Nestab saves you time, consider supporting its development:

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-%E2%98%95-FBBF24?style=flat-square&labelColor=1F1F1F)](https://buymeacoffee.com/NightIntel)

---

## Contact

Have a bug, idea, or just want to say hi?

📧 [selfmonk@gmail.com](mailto:selfmonk@gmail.com)

---

## License

MIT © NightIntel

Permission is hereby granted, free of charge, to any person obtaining a copy of this software to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the condition that the above copyright notice and permission notice be included in all copies or substantial portions of the Software.
