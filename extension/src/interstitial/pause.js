let secondsLeft = 10;
const countdownEl = document.getElementById('countdown-num');

const interval = setInterval(() => {
  secondsLeft -= 1;
  if (countdownEl) countdownEl.textContent = String(Math.max(0, secondsLeft));
  if (secondsLeft <= 0) {
    clearInterval(interval);
  }
}, 1000);

document.addEventListener('DOMContentLoaded', () => {
  // Back to study
  document.getElementById('btn-back')?.addEventListener('click', () => {
    window.close();
  });

  // Continue for 5 minutes (snooze)
  document.getElementById('btn-continue')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'snooze_nudges', payload: { minutes: 5 } }, () => {
      window.close();
    });
  });

  // Allow site for this session
  document.getElementById('btn-allow')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'allow_domain' }, () => {
      window.close();
    });
  });
});
