// ═══════════════════════════════════════
// NESTAB — popup.js
// v1.2 — core + smart UX + sync + export
// ═══════════════════════════════════════

'use strict';

// ── Utilities ──────────────────────────

function uuid() {
  return crypto.randomUUID();
}

function formatDate(ts) {
  const now = Date.now();
  const diff = now - ts;
  const d = new Date(ts);
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `Today, ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
  if (diff < 172800000) return 'Yesterday';
  return d.toLocaleDateString('it-IT', { day:'numeric', month:'short' });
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

// ── Storage ────────────────────────────

async function getSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get('nestab_settings', r => {
      resolve(r.nestab_settings || {
        restoreMode: 'new_window',   // 'new_window' | 'replace' | 'ask'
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

// ── Auto-name from open tabs ────────────

async function suggestName(tabs) {
  const domains = [...new Set(
    tabs
      .filter(t => t.url && !t.url.startsWith('chrome'))
      .map(t => getDomainName(t.url))
      .filter(Boolean)
  )].slice(0, 3);
  return domains.map(capitalize).join(' · ') || 'My workspace';
}

// ── Render ─────────────────────────────

function createFavicon(tab) {
  const img = document.createElement('img');
  img.width = 11;
  img.height = 11;
  // Use favicon service as fallback
  const domain = getDomainName(tab.url || '');
  if (tab.favIconUrl && tab.favIconUrl.startsWith('http')) {
    img.src = tab.favIconUrl;
    img.onerror = () => { img.src = `https://www.google.com/s2/favicons?sz=16&domain=${domain}`; };
  } else {
    img.src = `https://www.google.com/s2/favicons?sz=16&domain=${domain}`;
  }
  return img;
}

function renderPills(tabs) {
  const container = document.createElement('div');
  container.className = 'card-pills';
  const visible = tabs.slice(0, 4);
  const rest = tabs.length - visible.length;
  visible.forEach(tab => {
    const pill = document.createElement('span');
    pill.className = 'tab-pill';
    pill.appendChild(createFavicon(tab));
    const name = document.createElement('span');
    name.className = 'tab-pill-name';
    name.textContent = getDomainName(tab.url) || tab.title || '–';
    pill.appendChild(name);
    container.appendChild(pill);
  });
  if (rest > 0) {
    const more = document.createElement('span');
    more.className = 'tab-pill more';
    more.textContent = `+${rest}`;
    container.appendChild(more);
  }
  return container;
}

function makeSVG(path, size = 14) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', path);
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.2');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(p);
  return svg;
}

function renderCard(session, onUpdate) {
  const card = document.createElement('div');
  card.className = 'session-card';
  card.setAttribute('draggable', 'true');
  card.dataset.id = session.id;

  // Top row
  const top = document.createElement('div');
  top.className = 'card-top';

  const emoji = document.createElement('span');
  emoji.className = 'card-emoji';
  emoji.textContent = session.emoji || '📁';

  const name = document.createElement('span');
  name.className = 'card-name';
  name.textContent = session.name;
  name.title = session.name;

  // Double-click to rename
  name.addEventListener('dblclick', () => startRename(card, name, session, onUpdate));

  const meta = document.createElement('span');
  meta.className = 'card-meta';
  meta.textContent = `${formatDate(session.updatedAt)} · ${session.tabs.length} tab`;

  // Actions
  const actions = document.createElement('div');
  actions.className = 'card-actions';

  // Restore button
  const restoreBtn = document.createElement('button');
  restoreBtn.className = 'card-btn restore';
  restoreBtn.title = 'Restore workspace';
  restoreBtn.setAttribute('aria-label', 'Restore workspace');
  restoreBtn.appendChild(makeSVG('M4.5 2L11.5 7L4.5 12V2Z'));
  restoreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleRestore(session, restoreBtn);
  });

  // Pin button
  const pinBtn = document.createElement('button');
  pinBtn.className = 'card-btn pin' + (session.pinned ? ' active' : '');
  pinBtn.title = session.pinned ? 'Unpin' : 'Pin to top';
  pinBtn.setAttribute('aria-label', session.pinned ? 'Unpin' : 'Pin to top');
  pinBtn.appendChild(makeSVG('M9 2L10.5 5.5L14 6L11 9L12 13L9 11L6 13L7 9L4 6L7.5 5.5L9 2Z', 14));
  pinBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const sessions = await getSessions();
    const idx = sessions.findIndex(s => s.id === session.id);
    if (idx !== -1) {
      sessions[idx].pinned = !sessions[idx].pinned;
      await saveSessions(sessions);
      onUpdate();
    }
  });

  // Duplicate button
  const dupBtn = document.createElement('button');
  dupBtn.className = 'card-btn duplicate';
  dupBtn.title = 'Duplicate workspace';
  dupBtn.setAttribute('aria-label', 'Duplicate workspace');
  dupBtn.appendChild(makeSVG('M5 3H11V9H5V3ZM3 5H9V11H3V5Z'));
  dupBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const sessions = await getSessions();
    const original = sessions.find(s => s.id === session.id);
    if (original) {
      const copy = { ...original, id: uuid(), name: original.name + ' (copy)', updatedAt: Date.now(), createdAt: Date.now(), pinned: false };
      sessions.unshift(copy);
      await saveSessions(sessions);
      onUpdate();
    }
  });

  // Delete button (two-step confirm)
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'card-btn delete';
  deleteBtn.title = 'Delete workspace';
  deleteBtn.setAttribute('aria-label', 'Delete workspace');
  deleteBtn.appendChild(makeSVG('M3 4H11M5 4V3H9V4M4.5 4L5 11H9L9.5 4'));
  let deleteConfirming = false;
  let deleteTimer = null;
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!deleteConfirming) {
      deleteConfirming = true;
      deleteBtn.classList.add('confirming');
      deleteBtn.title = 'Click again to confirm';
      deleteTimer = setTimeout(() => {
        deleteConfirming = false;
        deleteBtn.classList.remove('confirming');
      }, 2500);
    } else {
      clearTimeout(deleteTimer);
      const sessions = await getSessions();
      const updated = sessions.filter(s => s.id !== session.id);
      await saveSessions(updated);
      onUpdate();
    }
  });

  actions.append(restoreBtn, pinBtn, dupBtn, deleteBtn);
  top.append(emoji, name, meta, actions);
  card.appendChild(top);
  card.appendChild(renderPills(session.tabs));

  // Drag & drop
  card.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', session.id);
    setTimeout(() => card.classList.add('dragging'), 0);
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));
  card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('drag-over'); });
  card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
  card.addEventListener('drop', async (e) => {
    e.preventDefault();
    card.classList.remove('drag-over');
    const fromId = e.dataTransfer.getData('text/plain');
    if (fromId === session.id) return;
    const sessions = await getSessions();
    const fromIdx = sessions.findIndex(s => s.id === fromId);
    const toIdx = sessions.findIndex(s => s.id === session.id);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = sessions.splice(fromIdx, 1);
    sessions.splice(toIdx, 0, moved);
    await saveSessions(sessions);
    onUpdate();
  });

  return card;
}

function startRename(card, nameEl, session, onUpdate) {
  const input = document.createElement('input');
  input.className = 'card-name-input';
  input.value = session.name;
  nameEl.replaceWith(input);
  input.focus();
  input.select();

  async function confirm() {
    const newName = input.value.trim() || session.name;
    const sessions = await getSessions();
    const idx = sessions.findIndex(s => s.id === session.id);
    if (idx !== -1) {
      sessions[idx].name = newName;
      sessions[idx].updatedAt = Date.now();
      await saveSessions(sessions);
    }
    onUpdate();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirm();
    if (e.key === 'Escape') onUpdate();
  });
  input.addEventListener('blur', confirm);
}

// ── Restore Logic ───────────────────────

let pendingRestore = null;

async function handleRestore(session, anchorEl) {
  const settings = await getSettings();
  if (settings.restoreMode === 'ask') {
    showRestoreTooltip(session, anchorEl);
  } else if (settings.restoreMode === 'replace') {
    restoreSession(session, false);
  } else {
    restoreSession(session, true);
  }
}

function showRestoreTooltip(session, anchorEl) {
  pendingRestore = session;
  const tooltip = document.getElementById('restore-tooltip');
  const backdrop = document.getElementById('tooltip-backdrop');
  const rect = anchorEl.getBoundingClientRect();
  tooltip.style.top = (rect.bottom + 4) + 'px';
  tooltip.style.left = Math.min(rect.left, 200) + 'px';
  tooltip.style.display = 'block';
  backdrop.style.display = 'block';
}

function hideRestoreTooltip() {
  document.getElementById('restore-tooltip').style.display = 'none';
  document.getElementById('tooltip-backdrop').style.display = 'none';
  pendingRestore = null;
}

async function restoreSession(session, newWindow) {
  const urls = session.tabs.map(t => t.url).filter(Boolean);
  if (!urls.length) return;
  if (newWindow) {
    await chrome.windows.create({ url: urls });
  } else {
    const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
    const win = current.windowId;
    // Open all but first
    for (let i = 1; i < urls.length; i++) {
      await chrome.tabs.create({ windowId: win, url: urls[i] });
    }
    // Navigate current tab
    await chrome.tabs.update(current.id, { url: urls[0] });
  }
  // Update last used
  const sessions = await getSessions();
  const idx = sessions.findIndex(s => s.id === session.id);
  if (idx !== -1) {
    sessions[idx].updatedAt = Date.now();
    await saveSessions(sessions);
  }
}

// ── Main Render ─────────────────────────

async function renderSessions(filter = '') {
  const sessions = await getSessions();
  const container = document.getElementById('sessions-container');
  const emptyState = document.getElementById('empty-state');
  const noResults = document.getElementById('no-results');
  const pinnedSection = document.getElementById('pinned-section');
  const recentSection = document.getElementById('recent-section');
  const pinnedList = document.getElementById('pinned-list');
  const recentList = document.getElementById('recent-list');

  pinnedList.replaceChildren();
  recentList.replaceChildren();

  const query = filter.toLowerCase().trim();
  const filtered = query
    ? sessions.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.tabs.some(t => getDomainName(t.url).toLowerCase().includes(query) || (t.title || '').toLowerCase().includes(query))
      )
    : sessions;

  if (sessions.length === 0) {
    emptyState.style.display = 'flex';
    noResults.style.display = 'none';
    pinnedSection.style.display = 'none';
    recentSection.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';

  if (filtered.length === 0) {
    noResults.style.display = 'flex';
    pinnedSection.style.display = 'none';
    recentSection.style.display = 'none';
    return;
  }

  noResults.style.display = 'none';

  const pinned = filtered.filter(s => s.pinned);
  const recent = filtered.filter(s => !s.pinned);

  const refresh = () => renderSessions(document.getElementById('search-input').value);

  if (pinned.length > 0) {
    pinnedSection.style.display = 'block';
    pinned.forEach(s => pinnedList.appendChild(renderCard(s, refresh)));
  } else {
    pinnedSection.style.display = 'none';
  }

  if (recent.length > 0) {
    recentSection.style.display = 'block';
    recent.forEach(s => recentList.appendChild(renderCard(s, refresh)));
  } else {
    recentSection.style.display = 'none';
  }
}

// ── Save Form Logic ─────────────────────

let currentEmoji = '📁';
let saveFormOpen = false;

function openSaveForm(prefillName = '') {
  saveFormOpen = true;
  const form = document.getElementById('save-form');
  form.classList.add('open');
  form.setAttribute('aria-hidden', 'false');
  const input = document.getElementById('save-input');
  if (prefillName) input.value = prefillName;
  input.focus();
  input.select();
}

function closeSaveForm() {
  saveFormOpen = false;
  const form = document.getElementById('save-form');
  form.classList.remove('open');
  form.setAttribute('aria-hidden', 'true');
  document.getElementById('save-input').value = '';
  currentEmoji = '📁';
  document.getElementById('emoji-btn').textContent = '📁';
  document.getElementById('emoji-grid').classList.remove('open');
}

async function confirmSave() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter(t => t.url && !t.url.startsWith('chrome://') && !t.url.startsWith('chrome-extension://'));
  if (!validTabs.length) { closeSaveForm(); return; }

  let name = document.getElementById('save-input').value.trim();
  if (!name) name = await suggestName(validTabs);

  const session = {
    id: uuid(),
    name,
    emoji: currentEmoji,
    tabs: validTabs.map(t => ({ url: t.url, title: t.title || '', favIconUrl: t.favIconUrl || '' })),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    pinned: false
  };

  const sessions = await getSessions();
  sessions.unshift(session);
  await saveSessions(sessions);
  closeSaveForm();
  await renderSessions(document.getElementById('search-input').value);
}

// ── Smart Banner ────────────────────────

async function checkSmartBanner() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter(t => t.url && !t.url.startsWith('chrome'));
  if (validTabs.length < 8) return;

  // Check if we already dismissed recently
  const dismissed = await new Promise(r => chrome.storage.local.get('nestab_banner_dismissed', d => r(d.nestab_banner_dismissed || 0)));
  if (Date.now() - dismissed < 1800000) return; // 30 min cooldown

  const sessions = await getSessions();
  const recentSave = sessions.find(s => Date.now() - s.updatedAt < 1800000);
  if (recentSave) return;

  const banner = document.getElementById('smart-banner');
  document.getElementById('smart-banner-text').textContent = `You have ${validTabs.length} tabs open — save them?`;
  banner.style.display = 'flex';
}

async function checkRecoveryBanner() {
  const snapshot = await new Promise(r => chrome.storage.local.get('nestab_last_snapshot', d => r(d.nestab_last_snapshot)));
  if (!snapshot || !snapshot.tabs || !snapshot.tabs.length) return;
  if (Date.now() - snapshot.ts > 3600000) return; // older than 1h, ignore

  // Check if recovery was already dismissed
  const dismissed = await new Promise(r => chrome.storage.local.get('nestab_recovery_dismissed', d => r(d.nestab_recovery_dismissed || 0)));
  if (dismissed > snapshot.ts) return;

  const banner = document.getElementById('recovery-banner');
  document.getElementById('recovery-text').textContent = `Recover ${snapshot.tabs.length} tabs from your last session`;
  banner.style.display = 'flex';
}

// ── Tab Count ───────────────────────────

async function updateTabCount() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  document.getElementById('tabs-count-num').textContent = tabs.length;
}

// ── Export / Import ─────────────────────

async function exportSessions() {
  const sessions = await getSessions();
  const json = JSON.stringify({ version: '1.2', exportedAt: Date.now(), sessions }, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const d = new Date();
  a.download = `nestab-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Init ────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {

  // Initial render
  await renderSessions();
  await updateTabCount();
  await checkSmartBanner();
  await checkRecoveryBanner();

  // Pre-fill save form with auto-name
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter(t => t.url && !t.url.startsWith('chrome'));
  const autoName = await suggestName(validTabs);
  document.getElementById('save-input').placeholder = autoName;

  // ── Header buttons ──
  document.getElementById('btn-settings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.getElementById('btn-save-open').addEventListener('click', async () => {
    if (saveFormOpen) {
      closeSaveForm();
    } else {
      openSaveForm();
    }
  });

  // ── Save form ──
  document.getElementById('btn-save-cancel').addEventListener('click', closeSaveForm);

  document.getElementById('btn-save-confirm').addEventListener('click', confirmSave);

  document.getElementById('save-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirmSave();
    if (e.key === 'Escape') closeSaveForm();
  });

  // ── Emoji picker ──
  document.getElementById('emoji-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('emoji-grid').classList.toggle('open');
  });

  document.getElementById('emoji-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('.emoji-opt');
    if (!btn) return;
    currentEmoji = btn.dataset.emoji;
    document.getElementById('emoji-btn').textContent = currentEmoji;
    document.getElementById('emoji-grid').classList.remove('open');
  });

  // ── Search ──
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');

  searchInput.addEventListener('input', () => {
    const val = searchInput.value;
    searchClear.style.display = val ? 'flex' : 'none';
    renderSessions(val);
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchClear.style.display = 'none';
    renderSessions('');
    searchInput.focus();
  });

  // ── Smart banner ──
  document.getElementById('smart-banner-save').addEventListener('click', async () => {
    document.getElementById('smart-banner').style.display = 'none';
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const validTabs = tabs.filter(t => t.url && !t.url.startsWith('chrome'));
    const name = await suggestName(validTabs);
    openSaveForm(name);
  });

  document.getElementById('smart-banner-dismiss').addEventListener('click', () => {
    document.getElementById('smart-banner').style.display = 'none';
    chrome.storage.local.set({ nestab_banner_dismissed: Date.now() });
  });

  // ── Recovery banner ──
  document.getElementById('recovery-confirm').addEventListener('click', async () => {
    document.getElementById('recovery-banner').style.display = 'none';
    const snapshot = await new Promise(r => chrome.storage.local.get('nestab_last_snapshot', d => r(d.nestab_last_snapshot)));
    if (!snapshot) return;
    await restoreSession({ tabs: snapshot.tabs }, true);
    chrome.storage.local.set({ nestab_recovery_dismissed: Date.now() });
  });

  document.getElementById('recovery-dismiss').addEventListener('click', () => {
    document.getElementById('recovery-banner').style.display = 'none';
    chrome.storage.local.set({ nestab_recovery_dismissed: Date.now() });
  });

  // ── Restore tooltip ──
  document.getElementById('restore-new-window').addEventListener('click', () => {
    if (pendingRestore) restoreSession(pendingRestore, true);
    hideRestoreTooltip();
  });
  document.getElementById('restore-replace').addEventListener('click', () => {
    if (pendingRestore) restoreSession(pendingRestore, false);
    hideRestoreTooltip();
  });
  document.getElementById('tooltip-backdrop').addEventListener('click', hideRestoreTooltip);

  // ── Close emoji on outside click ──
  document.addEventListener('click', () => {
    document.getElementById('emoji-grid').classList.remove('open');
  });
});
