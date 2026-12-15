import { describe, expect, it } from 'vitest';
import { checkAnswer, createTask, taskText } from '../../src/game/parentGate';
import { mulberry32 } from '../../src/game/random';

describe('E1 parent gate', () => {
  it('creates tasks with factors between 3 and 9', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 200; i++) {
      const t = createTask(rng);
      expect(t.a).toBeGreaterThanOrEqual(3);
      expect(t.a).toBeLessThanOrEqual(9);
      expect(t.b).toBeGreaterThanOrEqual(3);
      expect(t.b).toBeLessThanOrEqual(9);
    }
  });

  it('accepts only the correct product', () => {
    const t = { a: 7, b: 8 };
    expect(taskText(t)).toBe('7 × 8');
    expect(checkAnswer(t, '56')).toBe(true);
    expect(checkAnswer(t, ' 56 ')).toBe(true);
    expect(checkAnswer(t, '54')).toBe(false);
    expect(checkAnswer(t, '')).toBe(false);
    expect(checkAnswer(t, '5a')).toBe(false);
  });
});
