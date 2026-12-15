import { randInt, type Rng } from './random';

/** E1: a multiplication task a parent can solve and a 6-year-old (usually) cannot. */
export interface MathTask {
  a: number;
  b: number;
}

export function createTask(rng: Rng = Math.random): MathTask {
  return { a: randInt(rng, 3, 9), b: randInt(rng, 3, 9) };
}

export function taskText(t: MathTask): string {
  return `${t.a} × ${t.b}`;
}

export function checkAnswer(t: MathTask, input: string): boolean {
  if (!/^\d{1,3}$/.test(input.trim())) return false;
  return Number(input.trim()) === t.a * t.b;
}
