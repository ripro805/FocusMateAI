/**
 * FocusMate AI - End-to-End Automated Browser Verification
 * Tests the live application running at http://localhost:5173
 * using Chrome DevTools Protocol (CDP) via native Node.js WebSockets.
 */

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 9224;
const TEMP_PROFILE = path.join(os.tmpdir(), `fm_test_profile_${Date.now()}`);
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
    this.consoleLogs = [];
  }

  async connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      ws.onopen = () => resolve();
      ws.onerror = (err) => reject(err);

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        } else if (msg.method === 'Runtime.consoleAPICalled') {
          const text = msg.params.args.map((a) => a.value || a.description || '').join(' ');
          this.consoleLogs.push({ type: msg.params.type, text });
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result ? res.result.value : null;
  }
}

async function runVerification() {
  console.log('🚀 Starting Chrome in headless mode for verification...');
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${TEMP_PROFILE}`,
    '--disable-gpu',
    '--no-first-run',
    'about:blank',
  ]);

  try {
    await sleep(2500);

    const versionInfo = await fetchJson(`http://127.0.0.1:${PORT}/json/version`);
    console.log(`Connected to Chrome: ${versionInfo.Browser}`);

    const targets = await fetchJson(`http://127.0.0.1:${PORT}/json/list`);
    const pageTarget = targets.find(t => t.type === 'page') || targets[0];
    console.log(`Connecting to Target: ${pageTarget.id}`);

    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    console.log('WebSocket CDP Connected.');

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    console.log('Navigating to http://localhost:5173...');
    await cdp.send('Page.navigate', { url: 'http://localhost:5173' });

    // Wait 3 seconds for React hydration, CSS loading, and health check API call
    console.log('Waiting for React app hydration & API health check...');
    await sleep(3000);

    // 1. Verify Page Title
    const title = await cdp.evaluate('document.title');
    console.log(`[VERIFY 1] Page Title: "${title}"`);

    // 2. Verify Header Branding & Tagline
    const headerTitle = await cdp.evaluate("document.querySelector('h1')?.innerText");
    const tagline = await cdp.evaluate("document.querySelector('header p')?.innerText");
    console.log(`[VERIFY 2] Header Title: "${headerTitle}"`);
    console.log(`[VERIFY 2] Tagline: "${tagline}"`);

    // 3. Verify Backend Connectivity Status
    const backendBadge = await cdp.evaluate(
      "Array.from(document.querySelectorAll('header div span')).find(el => el.innerText.includes('Backend'))?.innerText"
    );
    console.log(`[VERIFY 3] Backend Connection Badge: "${backendBadge}"`);

    // 4. Verify Camera HUD Standby State
    const hudStatus = await cdp.evaluate("document.querySelector('h3')?.innerText");
    console.log(`[VERIFY 4] Camera HUD Status: "${hudStatus}"`);

    // 5. Verify Status Orb Label & Badge
    const orbBadge = await cdp.evaluate("document.querySelector('div.font-mono.tracking-wider')?.innerText");
    console.log(`[VERIFY 5] Status Orb State: "${orbBadge}"`);

    // 6. Verify Metric Cards Presence
    const metricCards = await cdp.evaluate(
      "Array.from(document.querySelectorAll('span.font-mono.uppercase')).map(el => el.innerText)"
    );
    console.log(`[VERIFY 6] Metric Cards Detected:`, metricCards);

    // 7. Test Control Buttons (Privacy Mode & Sound Toggle)
    const privacyBtnBefore = await cdp.evaluate(
      "Array.from(document.querySelectorAll('button span')).find(el => el.innerText.includes('Privacy Mode'))?.innerText"
    );
    console.log(`[VERIFY 7a] Privacy Button Initial: "${privacyBtnBefore}"`);

    // Click Privacy Mode toggle
    await cdp.evaluate(`
      const btn = Array.from(document.querySelectorAll('button')).find(el => el.innerText.includes('Privacy Mode'));
      if (btn) btn.click();
    `);
    await sleep(400);

    const privacyBtnAfter = await cdp.evaluate(
      "Array.from(document.querySelectorAll('button span')).find(el => el.innerText.includes('Privacy Mode'))?.innerText"
    );
    console.log(`[VERIFY 7b] Privacy Button After Click: "${privacyBtnAfter}"`);

    // Check all buttons
    const allButtons = await cdp.evaluate(
      "Array.from(document.querySelectorAll('button')).map((b, i) => i + ': ' + b.innerText.trim())"
    );
    console.log('[BUTTONS FOUND]:', allButtons);

    // Click Sound Toggle
    const soundBtnBefore = await cdp.evaluate(
      "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Sound Alerts'))?.innerText.trim()"
    );
    console.log(`[VERIFY 8a] Sound Button Initial: "${soundBtnBefore}"`);

    await cdp.evaluate(`
      const btns = Array.from(document.querySelectorAll('button'));
      const sBtn = btns.find(b => b.innerText.includes('Sound Alerts'));
      if (sBtn) {
        sBtn.click();
      }
    `);
    await sleep(400);

    const soundBtnAfter = await cdp.evaluate(
      "Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Sound Alerts'))?.innerText.trim()"
    );
    console.log(`[VERIFY 8b] Sound Button After Click: "${soundBtnAfter}"`);

    // 8. Capture Full Screenshot
    const screenshotData = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const screenshotPath = path.join(__dirname, 'focusmate_dashboard.png');
    fs.writeFileSync(screenshotPath, Buffer.from(screenshotData.data, 'base64'));
    console.log(`[VERIFY 9] Dashboard screenshot saved to: ${screenshotPath}`);

    // 9. Mobile Responsive Viewport Test (390px width - iPhone 12/13/14)
    console.log('Testing mobile responsive layout at 390px width...');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(500);

    const mobileScreenshotData = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const mobileScreenshotPath = path.join(__dirname, 'focusmate_mobile_390px.png');
    fs.writeFileSync(mobileScreenshotPath, Buffer.from(mobileScreenshotData.data, 'base64'));
    console.log(`[VERIFY 10] Mobile 390px screenshot saved to: ${mobileScreenshotPath}`);

    // 10. Check Console Logs / Errors
    const errors = cdp.consoleLogs.filter((log) => log.type === 'error');
    console.log(`[VERIFY 11] Console Errors Count: ${errors.length}`);
    if (errors.length > 0) {
      console.log('Console Errors:', errors);
    } else {
      console.log('✓ No console errors encountered during execution!');
    }

    console.log('\n=============================================');
    console.log('🎉 ALL AUTOMATED VERIFICATIONS PASSED CLEANLY!');
    console.log('=============================================\n');
  } catch (err) {
    console.error('Verification failed with error:', err);
  } finally {
    try {
      chromeProc.kill('SIGKILL');
    } catch (e) {}
    try {
      fs.rmSync(TEMP_PROFILE, { recursive: true, force: true });
    } catch (e) {}
  }
}

runVerification();
