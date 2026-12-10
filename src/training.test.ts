import { describe, expect, it } from 'vitest';
import { accuracy, createRun, createReview, erase, lessonPassed, remainingSeconds, speed, typeCharacter, weakestKeys } from './training';

describe('typing', () => {
  it('keeps a wrong attempt after the typo has been erased', () => {
    let run = createRun();
    run = typeCharacter(run, 'fj', 'g', 1000);
    run = erase(run);
    run = typeCharacter(run, 'fj', 'f', 2000);
    run = typeCharacter(run, 'fj', 'j', 3000);
    expect(run.typed).toBe('fj');
    expect(accuracy(run)).toBe(67);
    expect(run.keys.f).toEqual({ attempts: 2, errors: 1 });
  });

  it('counts only correctly placed characters towards typing speed', () => {
    let run = typeCharacter(createRun(), 'fj', 'g', 1000);
    run = typeCharacter(run, 'fj', 'j', 2000);
    expect(speed(run, 'fj', 13_000)).toBe(1);
  });

  it('ends the timer at sixty seconds', () => {
    expect(remainingSeconds(1000, 60_900)).toBe(1);
    expect(remainingSeconds(1000, 61_000)).toBe(0);
  });

  it('concentrates the review on keys with mistakes', () => {
    const review = createReview({ f: { attempts: 5, errors: 0 }, j: { attempts: 5, errors: 3 } });
    expect(review.targets).toEqual(['j']);
    expect(review.text.replaceAll(' ', '').split('j').length - 1).toBeGreaterThan(20);
  });

  it('uses unrounded accuracy to decide if a lesson passes', () => {
    const run = { ...createRun(), attempts: 19, correctAttempts: 18, typed: 'fj' };
    expect(accuracy(run)).toBe(95);
    expect(lessonPassed(run, 'fj')).toBe(false);
  });

  it('counts a physical Enter as one character without generating multiline reviews', () => {
    let run = typeCharacter(createRun(), '{\n  }', '{', 1000);
    run = typeCharacter(run, '{\n  }', 'x', 2000);
    run = erase(run);
    run = typeCharacter(run, '{\n  }', '\n', 3000);
    expect(run.typed).toBe('{\n');
    expect(accuracy(run)).toBe(67);
    expect(weakestKeys(run.keys)).toEqual([]);
  });
});
