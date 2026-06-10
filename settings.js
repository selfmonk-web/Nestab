// ═══════════════════════════════════════
// NESTAB — settings.js
// ═══════════════════════════════════════

'use strict';

// ── Storage helpers ─────────────────────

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

async function saveSettings(settings) {
  return new Promise(resolve => {
    chrome.storage.local.set({ nestab_settings: settings }, resolve);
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

// ── Load settings into UI ───────────────

async function loadSettings() {
  const settings = await getSettings();

  // Restore mode
  const restoreRadio = document.querySelector(`input[name="restoreMode"][value="${settings.restoreMode}"]`);
  if (restoreRadio) restoreRadio.checked = true;

  // Auto-save
  document.getElementById('autoSave').checked = settings.autoSave;
  document.getElementById('autoSaveInterval').value = settings.autoSaveInterval || 30;
  document.getElementById('autoSaveIntervalRow').style.display = settings.autoSave ? 'flex' : 'none';

  // Sync
  document.getElementById('syncEnabled').checked = settings.syncEnabled;
  document.getElementById('sync-warning').style.display = settings.syncEnabled ? 'flex' : 'none';

  // Theme
  const themeRadio = document.querySelector(`input[name="theme"][value="${settings.theme || 'system'}"]`);
  if (themeRadio) themeRadio.checked = true;

  // Ext version
  const manifest = chrome.runtime.getManifest();
  document.getElementById('ext-version').textContent = manifest.version;

  // Data stats
  await updateDataStats();
}

async function updateDataStats() {
  const sessions = await getSessions();
  document.getElementById('sessions-count').textContent = `${sessions.length} workspaces saved`;

  // Estimate storage size
  const json = JSON.stringify(sessions);
  const kb = (new Blob([json]).size / 1024).toFixed(1);
  document.getElementById('storage-size').textContent = `${kb} KB used`;
}

// ── Save a single setting ───────────────

async function updateSetting(key, value) {
  const settings = await getSettings();
  settings[key] = value;
  await saveSettings(settings);
}

// ── Export ──────────────────────────────

async function exportSessions() {
  const sessions = await getSessions();
  const json = JSON.stringify({ version: '1.2', exportedAt: Date.now(), sessions }, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const d = new Date();
  a.download = `nestab-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Import ──────────────────────────────

async function importSessions(file) {
  const status = document.getElementById('import-status');
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data.sessions || !Array.isArray(data.sessions)) throw new Error('Invalid format');

    const existing = await getSessions();
    const existingIds = new Set(existing.map(s => s.id));

    // Merge: skip duplicates by id
    const toAdd = data.sessions.filter(s => s.id && !existingIds.has(s.id));
    const merged = [...toAdd, ...existing];

    await saveSessions(merged);
    status.textContent = `✅ Imported ${toAdd.length} sessions (${data.sessions.length - toAdd.length} already existed).`;
    status.style.color = 'var(--success-text, #3B6D11)';
    await updateDataStats();
  } catch (e) {
    status.textContent = `❌ Error: ${e.message}`;
    status.style.color = 'var(--danger, #A32D2D)';
  }
}

// ── Init ────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {

  await loadSettings();

  // Restore mode radios
  document.querySelectorAll('input[name="restoreMode"]').forEach(radio => {
    radio.addEventListener('change', () => updateSetting('restoreMode', radio.value));
  });

  // Auto-save toggle
  document.getElementById('autoSave').addEventListener('change', async (e) => {
    await updateSetting('autoSave', e.target.checked);
    document.getElementById('autoSaveIntervalRow').style.display = e.target.checked ? 'flex' : 'none';
  });

  // Auto-save interval
  document.getElementById('autoSaveInterval').addEventListener('change', async (e) => {
    await updateSetting('autoSaveInterval', parseInt(e.target.value));
  });

  // Sync toggle
  document.getElementById('syncEnabled').addEventListener('change', async (e) => {
    await updateSetting('syncEnabled', e.target.checked);
    document.getElementById('sync-warning').style.display = e.target.checked ? 'flex' : 'none';
  });

  // Theme radios
  document.querySelectorAll('input[name="theme"]').forEach(radio => {
    radio.addEventListener('change', () => updateSetting('theme', radio.value));
  });

  // Export
  document.getElementById('btn-export').addEventListener('click', exportSessions);

  // Import
  document.getElementById('btn-import').addEventListener('click', () => {
    document.getElementById('import-file').click();
  });
  document.getElementById('import-file').addEventListener('change', (e) => {
    if (e.target.files[0]) importSessions(e.target.files[0]);
  });

  // Delete all — two step
  document.getElementById('btn-delete-all').addEventListener('click', () => {
    document.getElementById('delete-confirm').style.display = 'flex';
  });
  document.getElementById('btn-delete-confirm').addEventListener('click', async () => {
    await saveSessions([]);
    document.getElementById('delete-confirm').style.display = 'none';
    await updateDataStats();
    document.getElementById('import-status').textContent = 'All workspaces deleted.';
    document.getElementById('import-status').style.color = 'var(--text-muted)';
  });
  document.getElementById('btn-delete-cancel').addEventListener('click', () => {
    document.getElementById('delete-confirm').style.display = 'none';
  });

});
