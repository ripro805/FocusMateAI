# Phone Detection Evaluation Harness

This harness measures on-device phone detection accuracy, latency, and false positive rates under controlled lighting, postures, and distractor scenarios.

## Metrics Evaluated
1. **Precision & Recall**: Phone in-hand / in-use detection accuracy (IoU >= 0.50).
2. **False Alarm Rate**: Misidentifications on distractor objects (calculators, notebooks, black mugs, TV remotes).
3. **Inference Latency**: p50, p95, p99 wall-clock runtime in milliseconds.
4. **Adaptive Cadence**: Transition behavior under high load (3 Hz -> 2 Hz -> 1 Hz).

## Usage
```bash
# Run synthetic evaluation
node scripts/eval_phone/eval.mjs
```

## Directory Structure
- `eval.mjs`: Automated CLI test runner evaluating synthetic scenarios and tracker state transitions.
- `labeled/`: (Git-ignored) Local annotated video clips and ground-truth JSON files for internal development.
