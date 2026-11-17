import WebSocket from 'ws';

const CONCURRENT_CLIENTS = parseInt(process.env.CONCURRENT_CLIENTS || '20', 10);
const TARGET_WS_URL = process.env.WS_URL || 'ws://localhost:8000/ws/live/test-room/';
const DURATION_SECONDS = 5;

console.log(`[ws-load] Launching WebSocket load test with ${CONCURRENT_CLIENTS} concurrent connections to ${TARGET_WS_URL}...`);

let connected = 0;
let errors = 0;
const sockets = [];

for (let i = 0; i < CONCURRENT_CLIENTS; i++) {
  try {
    const ws = new WebSocket(TARGET_WS_URL);
    sockets.push(ws);

    ws.on('open', () => {
      connected++;
    });

    ws.on('error', () => {
      errors++;
    });
  } catch (err) {
    errors++;
  }
}

setTimeout(() => {
  console.log(`[ws-load] Test finished after ${DURATION_SECONDS}s:`);
  console.log(`- Total attempted: ${CONCURRENT_CLIENTS}`);
  console.log(`- Connected / Ready: ${connected}`);
  console.log(`- Failed / Refused (Expected if Channels daemon not running): ${errors}`);

  // Cleanly close any open sockets
  sockets.forEach((s) => {
    try {
      if (s.readyState === WebSocket.OPEN) s.close();
    } catch {}
  });

  process.exit(0);
}, DURATION_SECONDS * 1000);
