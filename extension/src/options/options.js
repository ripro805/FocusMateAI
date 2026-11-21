import { extractDomain } from '../background/domain.js';
import { StorageManager } from '../background/storage.js';

const storage = new StorageManager();

async function loadSettings() {
  const settings = await storage.getSettings();

  const gentleEl = document.getElementById('pref-gentle-mode');
  const notifEl = document.getElementById('pref-notifications');
  const interEl = document.getElementById('pref-interstitial');

  if (gentleEl) gentleEl.checked = !!settings.gentleMode;
  if (notifEl) notifEl.checked = settings.notificationsEnabled !== false;
  if (interEl) interEl.checked = !!settings.interstitialEnabled;
}

async function saveSettings() {
  const gentleEl = document.getElementById('pref-gentle-mode');
  const notifEl = document.getElementById('pref-notifications');
  const interEl = document.getElementById('pref-interstitial');

  await storage.saveSettings({
    gentleMode: gentleEl ? gentleEl.checked : false,
    notificationsEnabled: notifEl ? notifEl.checked : true,
    interstitialEnabled: interEl ? interEl.checked : false,
  });
}

async function renderOverrides() {
  const listEl = document.getElementById('override-list');
  if (!listEl) return;

  const overrides = await storage.getCategoryOverrides();
  const entries = Object.entries(overrides);

  if (entries.length === 0) {
    listEl.innerHTML = '<li class="list-item" style="color: var(--text-muted)">No custom category overrides.</li>';
    return;
  }

  listEl.innerHTML = entries
    .map(
      ([domain, cat]) => `
    <li class="list-item">
      <div>
        <span class="item-domain">${domain}</span>
        <span class="item-cat">${cat}</span>
      </div>
      <button class="btn-del" data-del-override="${domain}">Remove</button>
    </li>
  `
    )
    .join('');

  listEl.querySelectorAll('[data-del-override]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const d = e.target.getAttribute('data-del-override');
      await storage.removeCategoryOverride(d);
      renderOverrides();
    });
  });
}

async function renderIgnoreList() {
  const listEl = document.getElementById('ignore-list');
  if (!listEl) return;

  const ignored = await storage.getIgnoredDomains();
  if (ignored.length === 0) {
    listEl.innerHTML = '<li class="list-item" style="color: var(--text-muted)">No ignored domains.</li>';
    return;
  }

  listEl.innerHTML = ignored
    .map(
      (domain) => `
    <li class="list-item">
      <span class="item-domain">${domain}</span>
      <button class="btn-del" data-del-ignore="${domain}">Remove</button>
    </li>
  `
    )
    .join('');

  listEl.querySelectorAll('[data-del-ignore]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const d = e.target.getAttribute('data-del-ignore');
      await storage.removeIgnoredDomain(d);
      renderIgnoreList();
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  renderOverrides();
  renderIgnoreList();

  // Settings change listeners
  ['pref-gentle-mode', 'pref-notifications', 'pref-interstitial'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', saveSettings);
  });

  // Add override button
  document.getElementById('btn-add-override')?.addEventListener('click', async () => {
    const input = document.getElementById('input-domain');
    const select = document.getElementById('select-category');
    if (!input || !select) return;

    const raw = input.value.trim();
    if (!raw) return;

    const domain = extractDomain(raw);
    const cat = select.value;
    await storage.setCategoryOverride(domain, cat);
    input.value = '';
    renderOverrides();
  });

  // Add ignore button
  document.getElementById('btn-add-ignore')?.addEventListener('click', async () => {
    const input = document.getElementById('input-ignore-domain');
    if (!input) return;

    const raw = input.value.trim();
    if (!raw) return;

    const domain = extractDomain(raw);
    await storage.addIgnoredDomain(domain);
    input.value = '';
    renderIgnoreList();
  });

  // Export Data
  document.getElementById('btn-export-data')?.addEventListener('click', async () => {
    const overrides = await storage.getCategoryOverrides();
    const ignored = await storage.getIgnoredDomains();
    const settings = await storage.getSettings();

    const data = {
      exportDate: new Date().toISOString(),
      overrides,
      ignored,
      settings,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusmate-companion-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Delete All Data
  document.getElementById('btn-delete-all')?.addEventListener('click', async () => {
    if (confirm('Are you sure you want to delete all extension data? This cannot be undone.')) {
      await storage.deleteAllData();
      renderOverrides();
      renderIgnoreList();
      loadSettings();
      const statusEl = document.getElementById('delete-status');
      if (statusEl) statusEl.textContent = 'All extension data deleted successfully.';
    }
  });
});
