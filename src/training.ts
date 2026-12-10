export type KeyStat = { attempts: number; errors: number };
export type KeyStats = Record<string, KeyStat>;
export type Mode = 'lesson' | 'code' | 'review' | 'test';

export type Run = {
  typed: string;
  startedAt: number | null;
  attempts: number;
  correctAttempts: number;
  keys: KeyStats;
};

export const TEST_SECONDS = 60;
export const PASS_ACCURACY = 95;

export function createRun(): Run {
  return { typed: '', startedAt: null, attempts: 0, correctAttempts: 0, keys: {} };
}

export function typeCharacter(run: Run, text: string, character: string, now: number): Run {
  const expected = text[run.typed.length];
  if (!expected || (character !== '\n' && !/^[ -~]$/.test(character))) return run;
  const correct = character === expected;
  const key = expected.toLowerCase();
  const previous = run.keys[key] ?? { attempts: 0, errors: 0 };
  return {
    typed: run.typed + character,
    startedAt: run.startedAt ?? now,
    attempts: run.attempts + 1,
    correctAttempts: run.correctAttempts + Number(correct),
    keys: { ...run.keys, [key]: { attempts: previous.attempts + 1, errors: previous.errors + Number(!correct) } },
  };
}

export function erase(run: Run, count = 1): Run {
  return { ...run, typed: run.typed.slice(0, Math.max(0, run.typed.length - count)) };
}

export function accuracy(run: Run): number {
  return run.attempts ? Math.round(run.correctAttempts * 100 / run.attempts) : 0;
}

export function lessonPassed(run: Run, text: string): boolean {
  return run.attempts > 0 && run.typed === text && run.correctAttempts * 100 >= run.attempts * PASS_ACCURACY;
}

export function speed(run: Run, text: string, now: number): number {
  if (run.startedAt === null) return 0;
  const elapsed = Math.max(1000, now - run.startedAt);
  const correct = [...run.typed].filter((character, index) => character === text[index]).length;
  return Math.round(correct * 12_000 / elapsed);
}

export function remainingSeconds(startedAt: number | null, now: number): number {
  if (startedAt === null) return TEST_SECONDS;
  return Math.max(0, Math.ceil(TEST_SECONDS - (now - startedAt) / 1000));
}

export function weakestKeys(stats: KeyStats): string[] {
  return Object.entries(stats)
    .filter(([key, stat]) => key !== ' ' && key !== '\n' && stat.errors > 0)
    .sort(([, a], [, b]) => b.errors / b.attempts - a.errors / a.attempts || b.errors - a.errors)
    .slice(0, 3)
    .map(([key]) => key);
}

export function createReview(stats: KeyStats, fallback = ['f', 'j']) {
  const weakest = weakestKeys(stats);
  const targets = weakest.length ? weakest : fallback;
  const neighbors = ['f', 'j', 'd', 'k', 'a', 'l'];
  const text = Array.from({ length: 16 }, (_, index) => {
    const key = targets[index % targets.length];
    const other = neighbors[index % neighbors.length];
    return index % 2 ? key + other + key : other + key + key;
  }).join(' ');
  return { targets, text };
}
