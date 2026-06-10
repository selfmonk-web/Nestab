# Privacy Policy — Nestab

**Last updated:** June 2026  
**Contact:** [selfmonk@gmail.com](mailto:selfmonk@gmail.com)

---

## The Short Version

Nestab collects **nothing**. Your data lives entirely on your device and is never transmitted anywhere.

---

## Data We Collect

**None.**

Nestab does not collect, store, transmit, or share any personal data, browsing history, or usage information with any external party — including the developer.

---

## What Stays on Your Device

The only data Nestab touches is the workspace data you explicitly create:

| Data | Where it's stored | Who can access it |
|---|---|---|
| Workspace names and emoji | `chrome.storage.local` or `chrome.storage.sync` | Only you, only on your device |
| Tab URLs and titles | `chrome.storage.local` | Only you, only on your device |
| Session snapshots (crash recovery) | `chrome.storage.local` | Only you, only on your device |
| Extension settings | `chrome.storage.local` | Only you, only on your device |

`chrome.storage.local` — data stored locally on your machine, never sent anywhere.  
`chrome.storage.sync` — if you enable cross-device sync, your workspace data is synced via your personal Google account through Chrome's built-in sync infrastructure. This is governed by [Google's Privacy Policy](https://policies.google.com/privacy), not by Nestab.

---

## Permissions Explained

Nestab requests only the minimum permissions required to function:

| Permission | Why it's needed |
|---|---|
| `storage` | Save and retrieve your workspaces locally |
| `tabs` | Read the URLs and titles of your open tabs when you save a workspace |
| `alarms` | Schedule periodic snapshots and auto-save intervals |
| `windows` | Open workspaces in a new browser window when restoring |

Nestab does **not** request:
- `history` — we never read your browsing history
- `bookmarks` — we never touch your bookmarks
- `cookies` — we never read or write cookies
- `webRequest` — we never intercept network traffic
- Any host permissions — we never make external network requests

---

## No Analytics, No Tracking

Nestab contains zero analytics code. There are no SDKs, no beacons, no telemetry, no error reporting services, no third-party scripts of any kind loaded at runtime.

The only external link in the extension is the **Buy Me a Coffee** button, which is a passive `<a href>` link — it does nothing unless you actively click it.

---

## No External Servers

Nestab has no backend. There is no server, no API, no database, no cloud infrastructure operated by the developer. The extension operates entirely within your browser.

---

## Data Deletion

To delete all data stored by Nestab:

1. Open Nestab → Settings → Data → **Delete all workspaces**
2. Or: go to `chrome://extensions` → Nestab → **Remove** — this deletes all associated storage automatically

---

## Children's Privacy

Nestab does not knowingly collect any information from anyone, including minors. Since we collect no data at all, there is nothing specific to children to address.

---

## Changes to This Policy

If this policy ever changes materially, the updated version will be published in this repository with an updated date at the top. Since Nestab collects no data, changes are expected to be minimal.

---

## Contact

Questions about privacy?

📧 [selfmonk@gmail.com](mailto:selfmonk@gmail.com)  
☕ [buymeacoffee.com/NightIntel](https://buymeacoffee.com/NightIntel)
