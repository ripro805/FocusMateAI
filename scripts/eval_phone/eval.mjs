#!/usr/bin/env node
/**
 * Synthetic Phone Detection Evaluation Runner
 * Evaluates tracker matching, hysteresis, and false positive rejection.
 */

import { PhoneTracker } from '../../frontend/src/lib/phone/tracker.js';
import { PhoneUsage } from '../../frontend/src/lib/phone/usage.js';
import { AdaptiveRateController } from '../../frontend/src/lib/phone/adaptiveRate.js';

console.log('--- Running FocusMate AI Phone Detection Synthetic Benchmark ---');

let passed = 0;
let failed = 0;

function assert(condition, name) {
  if (condition) {
    console.log(`  [PASS] ${name}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${name}`);
    failed++;
  }
}

// 1. Tracker IoU & ID Persistence
const tracker = new PhoneTracker();
const frameDims = { w: 640, h: 480 };
let t0 = 1000;
let tracks = tracker.update([{ box: { x: 0.2, y: 0.3, w: 0.15, h: 0.25 }, score: 0.85 }], t0, frameDims);
assert(tracks.length === 1, 'Initial track created');
const trackId = tracks[0].id;

t0 += 200;
tracks = tracker.update([{ box: { x: 0.21, y: 0.31, w: 0.15, h: 0.25 }, score: 0.88 }], t0, frameDims);
assert(tracks.length === 1 && tracks[0].id === trackId, 'Track ID preserved under smooth motion');
assert(tracks[0].visible === true, 'K-of-M visible hysteresis confirmed');

// 2. Distractor Suppression (Face overlap)
const usage = new PhoneUsage({ sensitivity: 'medium' });
const faceBox = { x: 0.3, y: 0.2, w: 0.4, h: 0.5 };
const overlappingTrack = {
  id: 1,
  visible: true,
  box: { x: 0.35, y: 0.25, w: 0.3, h: 0.4 },
  emaConf: 0.9,
};
const trigger = usage._evalTriggers(overlappingTrack, frameDims, faceBox, t0);
assert(!trigger.triggered, 'Distractor overlapping face correctly suppressed');

// 3. Adaptive Rate Controller Bench
const rate = new AdaptiveRateController();
assert(rate.currentHz === 3, 'Initial rate is 3 Hz');
for (let i = 0; i < 20; i++) rate.recordInference(140);
assert(rate.currentHz === 2, 'Stepped down to 2 Hz under load');

console.log(`\nBenchmark Results: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
