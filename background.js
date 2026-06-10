// ═══════════════════════════════════════
// NESTAB — background.js (Service Worker)
// Snapshot, auto-save, crash recovery
// ═══════════════════════════════════════

'use strict';

// ── Helpers ─────────────────────────────

function uuid() {
  return crypto.randomUUID();
}

function getDomainName(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '').split('.')[0];
  } catch { return ''; }
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

async function getSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get('nestab_settings', r => {
      resolve(r.nestab_settings || {
        restoreMode: 'new_window',
        autoSave: false,
        autoSaveInterval: 30,
        syncEnabled: false,
        theme: 'system'
      });
    });
  });
}

async function getSessions() {
  const settings = await getSettings();
  const store = settings.syncEnabled ? chrome.storage.sync : chrome.storage.local;
  return new Promise(resolve => {
    store.get('nestab_sessions', r => {
      resolve(Array.isArray(r.nestab_sessions) ? r.nestab_sessions : []);
    });
  });
}

async function saveSessions(sessions) {
  const settings = await getSettings();
  const store = settings.syncEnabled ? chrome.storage.sync : chrome.storage.local;
  return new Promise(resolve => {
    store.set({ nestab_sessions: sessions }, resolve);
  });
}

async function getValidTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  return tabs.filter(t => t.url && !t.url.startsWith('chrome://') && !t.url.startsWith('chrome-extension://'));
}

// ── Snapshot (crash recovery) ────────────

async function takeSnapshot() {
  try {
    const tabs = await getValidTabs();
    if (!tabs.length) return;
    await chrome.storage.local.set({
      nestab_last_snapshot: {
        ts: Date.now(),
        tabs: tabs.map(t => ({ url: t.url, title: t.title || '', favIconUrl: t.favIconUrl || '' }))
      }
    });
  } catch (e) {
    console.error('[Nestab] Snapshot error:', e);
  }
}

// ── Auto-save ────────────────────────────

async function autoSave() {
  try {
    const settings = await getSettings();
    if (!settings.autoSave) return;

    const tabs = await getValidTabs();
    if (!tabs.length) return;

    const domains = [...new Set(tabs.map(t => getDomainName(t.url)).filter(Boolean))].slice(0, 3);
    const name = `Auto-save ${new Date().getHours().toString().padStart(2,'0')}:${new Date().getMinutes().toString().padStart(2,'0')}`;

    const sessions = await getSessions();
    // Replace existing auto-save if present
    const autoIdx = sessions.findIndex(s => s.name.startsWith('Auto-save'));
    const session = {
      id: autoIdx !== -1 ? sessions[autoIdx].id : uuid(),
      name,
      emoji: '🔄',
      tabs: tabs.map(t => ({ url: t.url, title: t.title || '', favIconUrl: t.favIconUrl || '' })),
      createdAt: autoIdx !== -1 ? sessions[autoIdx].createdAt : Date.now(),
      updatedAt: Date.now(),
      pinned: false
    };

    if (autoIdx !== -1) {
      sessions[autoIdx] = session;
    } else {
      sessions.unshift(session);
    }

    await saveSessions(sessions);
  } catch (e) {
    console.error('[Nestab] Auto-save error:', e);
  }
}

// ── Alarm Setup ──────────────────────────

async function setupAlarms() {
  const settings = await getSettings();

  // Always take snapshot every 5 min
  await chrome.alarms.create('nestab_snapshot', { periodInMinutes: 5 });

  // Auto-save alarm
  if (settings.autoSave) {
    await chrome.alarms.create('nestab_autosave', { periodInMinutes: settings.autoSaveInterval || 30 });
  } else {
    await chrome.alarms.clear('nestab_autosave');
  }
}

// ── Event Listeners ──────────────────────

chrome.runtime.onInstalled.addListener(async () => {
  await setupAlarms();
  await takeSnapshot();
});

chrome.runtime.onStartup.addListener(async () => {
  await setupAlarms();
  await takeSnapshot();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'nestab_snapshot') {
    await takeSnapshot();
  } else if (alarm.name === 'nestab_autosave') {
    await autoSave();
  }
});

// Re-setup alarms when settings change
chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.nestab_settings) {
    await chrome.alarms.clearAll();
    await setupAlarms();
  }
});

// Take snapshot on tab changes (debounced)
let snapshotDebounce = null;
function scheduleSnapshot() {
  clearTimeout(snapshotDebounce);
  snapshotDebounce = setTimeout(takeSnapshot, 3000);
}

chrome.tabs.onCreated.addListener(scheduleSnapshot);
chrome.tabs.onRemoved.addListener(scheduleSnapshot);
chrome.tabs.onUpdated.addListener((id, change) => {
  if (change.status === 'complete') scheduleSnapshot();
});
