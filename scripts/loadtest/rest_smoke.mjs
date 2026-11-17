#!/usr/bin/env node
/**
 * REST Smoke / Mini Load Test for FocusMate AI
 * Sends concurrent HTTP requests to health, readiness, and remote config endpoints.
 * Calculates p50, p95, p99 latency and verifies error rates.
 *
 * Usage:
 *   node scripts/loadtest/rest_smoke.mjs [--url http://localhost:8000] [--concurrency 10] [--requests 100]
 */

const args = process.argv.slice(2);
function getArg(flag, defaultValue) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : defaultValue;
}

const baseUrl = getArg('--url', 'http://127.0.0.1:8000').replace(/\/$/, '');
const concurrency = parseInt(getArg('--concurrency', '10'), 10);
const totalRequests = parseInt(getArg('--requests', '100'), 10);

const TARGET_ENDPOINTS = [
  '/api/health/',
  '/api/ready/',
  '/api/v1/config/',
];

function calculatePercentile(latencies, p) {
  if (latencies.length === 0) return 0;
  const sorted = [...latencies].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
}

async function runWorker(tasks, results) {
  while (tasks.length > 0) {
    const endpoint = tasks.pop();
    if (!endpoint) break;

    const start = performance.now();
    try {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        headers: { 'X-FocusMate-Client': 'web' },
      });
      const duration = performance.now() - start;
      results.push({
        endpoint,
        status: res.status,
        duration,
        ok: res.ok,
      });
    } catch (err) {
      const duration = performance.now() - start;
      results.push({
        endpoint,
        status: 0,
        duration,
        ok: false,
        error: err.message,
      });
    }
  }
}

async function main() {
  console.log(`[REST Smoke Test] Target Base: ${baseUrl}`);
  console.log(`[REST Smoke Test] Concurrency: ${concurrency}, Total Requests: ${totalRequests}\n`);

  // Build task queue evenly distributed across endpoints
  const tasks = [];
  for (let i = 0; i < totalRequests; i++) {
    tasks.push(TARGET_ENDPOINTS[i % TARGET_ENDPOINTS.length]);
  }

  const results = [];
  const startTotal = performance.now();

  const workers = [];
  for (let c = 0; c < concurrency; c++) {
    workers.push(runWorker(tasks, results));
  }
  await Promise.all(workers);

  const totalTime = performance.now() - startTotal;

  const successful = results.filter(r => r.ok);
  const failed = results.filter(r => !r.ok);
  const latencies = successful.map(r => r.duration);

  console.log('----------------------------------------------------');
  console.log(`Completed ${results.length} requests in ${(totalTime / 1000).toFixed(2)}s`);
  console.log(`Throughput: ${(results.length / (totalTime / 1000)).toFixed(1)} req/sec`);
  console.log(`Successful: ${successful.length} (${((successful.length / results.length) * 100).toFixed(1)}%)`);
  console.log(`Failed:     ${failed.length}`);

  if (latencies.length > 0) {
    console.log(`Latency p50: ${calculatePercentile(latencies, 50).toFixed(1)}ms`);
    console.log(`Latency p95: ${calculatePercentile(latencies, 95).toFixed(1)}ms`);
    console.log(`Latency p99: ${calculatePercentile(latencies, 99).toFixed(1)}ms`);
  }
  console.log('----------------------------------------------------');

  if (failed.length > 0) {
    console.error(`\n❌ Smoke test failed with ${failed.length} error(s). Sample: ${failed[0].error || failed[0].status}`);
    process.exit(1);
  } else {
    console.log('\n✅ All REST smoke test checks passed cleanly.');
  }
}

main().catch(err => {
  console.error('Fatal load test runner error:', err);
  process.exit(1);
});
