import { describe, it, expect } from 'vitest';
import { computeItemsProgress, computeTimeProgress } from '../taskUtils.js';

describe('Module 13 Task Planner Helpers', () => {
  it('computes subtask/checklist progress safely without division by zero', () => {
    expect(computeItemsProgress([])).toEqual({ total: 0, completed: 0, percentage: 0 });
    expect(
      computeItemsProgress([
        { id: '1', is_completed: true },
        { id: '2', is_completed: false },
        { id: '3', is_completed: true },
      ])
    ).toEqual({ total: 3, completed: 2, percentage: 67 });
  });

  it('computes time progress clamped between 0 and 100', () => {
    expect(computeTimeProgress(0, 0)).toBe(0);
    expect(computeTimeProgress(900, 30)).toBe(50);
    expect(computeTimeProgress(5000, 30)).toBe(100);
  });
});
