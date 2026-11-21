import { extractDomain } from '../background/domain.js';
import { classifyDomain } from '../background/categories.js';
import { StorageManager } from '../background/storage.js';

const storage = new StorageManager();

function formatSeconds(sec) {
  if (!sec || sec <= 0) return '0m';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m`;
}

async function updatePopupUI() {
  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    let currentDomain = 'neutral';
    if (tabs && tabs[0]?.url) {
      currentDomain = extractDomain(tabs[0].url);
    }

    const domainEl = document.getElementById('current-domain');
    const categoryEl = document.getElementById('current-category');
    if (domainEl) domainEl.textContent = currentDomain;

    const overrides = await storage.getCategoryOverrides();
    const ignored = await storage.getIgnoredDomains();
    const sessionAllowed = await storage.getSessionAllowed();

    const category = classifyDomain(currentDomain, {
      sessionAllowed,
      userIgnored: ignored,
      userOverrides: overrides,
    });

    if (categoryEl) {
      categoryEl.textContent = category;
      categoryEl.className = `category-pill ${category}`;
    }

    // Ask background service worker for summary
    chrome.runtime.sendMessage({ type: 'get_summary' }, (response) => {
      if (chrome.runtime.lastError || !response?.ok) return;

      const { summary, isPaused } = response;
      const statusPill = document.getElementById('status-pill');

      if (statusPill) {
        if (summary.web_tracking_active_seconds > 0) {
          if (isPaused) {
            statusPill.textContent = 'Paused';
            statusPill.className = 'status-pill paused';
          } else {
            statusPill.textContent = 'Active';
            statusPill.className = 'status-pill active';
          }
        } else {
          statusPill.textContent = 'Standby';
          statusPill.className = 'status-pill standby';
        }
      }

      const studyEl = document.getElementById('time-study');
      const mixedEl = document.getElementById('time-mixed');
      const offtaskEl = document.getElementById('time-offtask');
      const switchesEl = document.getElementById('stat-switches');

      if (studyEl) studyEl.textContent = formatSeconds(summary.web_study_seconds);
      if (mixedEl) mixedEl.textContent = formatSeconds(summary.web_mixed_seconds);
      if (offtaskEl) offtaskEl.textContent = formatSeconds(summary.web_offtask_seconds);
      if (switchesEl) switchesEl.textContent = String(summary.web_tab_switches || 0);
    });

    // Ask for top domains
    chrome.runtime.sendMessage({ type: 'get_top_domains', payload: { limit: 5 } }, (response) => {
      if (chrome.runtime.lastError || !response?.ok) return;

      const listEl = document.getElementById('top-sites-list');
      if (!listEl) return;

      const top = response.topDomains || [];
      if (top.length === 0) {
        listEl.innerHTML = '<li class="empty-text">No browsing activity in this session.</li>';
        return;
      }

      listEl.innerHTML = top
        .map(
          (item) => `
        <li class="site-row">
          <span class="site-name">${item.domain}</span>
          <span class="site-time">${formatSeconds(item.seconds)}</span>
        </li>
      `
        )
        .join('');
    });
  } catch (err) {
    console.warn('Popup update failed:', err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updatePopupUI();

  // Allow for session button
  document.getElementById('btn-allow')?.addEventListener('click', async () => {
    const domain = document.getElementById('current-domain')?.textContent;
    if (domain && domain !== 'neutral') {
      chrome.runtime.sendMessage({ type: 'allow_domain', payload: { domain } }, () => {
        updatePopupUI();
      });
    }
  });

  // Ignore site button
  document.getElementById('btn-ignore')?.addEventListener('click', async () => {
    const domain = document.getElementById('current-domain')?.textContent;
    if (domain && domain !== 'neutral') {
      await storage.addIgnoredDomain(domain);
      updatePopupUI();
    }
  });

  // Snooze 5m button
  document.getElementById('btn-snooze')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'snooze_nudges', payload: { minutes: 5 } }, () => {
      window.close();
    });
  });

  // Open options button
  document.getElementById('btn-options')?.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
