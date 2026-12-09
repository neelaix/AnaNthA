import { describe, expect, it } from 'vitest';
import {
  advanceByClock,
  initialState,
  minutesForPhase,
  nextPhase,
  type ClockState,
  type FocusConfig,
} from './usePomodoro';

const config: FocusConfig = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
};

const clock = (overrides: Partial<ClockState> = {}): ClockState => ({
  ...initialState(config),
  isRunning: true,
  endsAt: 0,
  ...overrides,
});

describe('usePomodoro timer logic', () => {
  it('starts on the configured focus duration', () => {
    const state = initialState(config);
    expect(state.phase).toBe('focus');
    expect(state.totalTime).toBe(25 * 60);
    expect(state.timeLeft).toBe(25 * 60);
    expect(state.isRunning).toBe(false);
  });

  it('resolves minutes per phase with clamping', () => {
    expect(minutesForPhase('focus', config)).toBe(25);
    expect(minutesForPhase('shortBreak', config)).toBe(5);
    expect(minutesForPhase('longBreak', config)).toBe(15);
    expect(minutesForPhase('focus', { ...config, focusMinutes: 0 })).toBe(1);
    expect(minutesForPhase('focus', { ...config, focusMinutes: 999 })).toBe(180);
  });

  it('serves a long break every fourth focus session', () => {
    expect(nextPhase({ phase: 'focus', timeLeft: 0, totalTime: 0, isRunning: true, sessionsCompleted: 4 }, config)).toBe('longBreak');
    expect(nextPhase({ phase: 'focus', timeLeft: 0, totalTime: 0, isRunning: true, sessionsCompleted: 3 }, config)).toBe('shortBreak');
    expect(nextPhase({ phase: 'shortBreak', timeLeft: 0, totalTime: 0, isRunning: true, sessionsCompleted: 2 }, config)).toBe('focus');
  });

  it('does not advance while paused', () => {
    const state = clock({ isRunning: false });
    expect(advanceByClock(state, 1_000_000, config).next).toBe(state);
  });

  it('derives remaining time from the absolute deadline', () => {
    const now = 1_000_000;
    const { next, completed } = advanceByClock(clock({ endsAt: now + 60_000 }), now, config);
    expect(completed).toBeUndefined();
    expect(next.timeLeft).toBe(60);
    expect(next.isRunning).toBe(true);
  });

  it('stays accurate when the interval was skipped (background tab)', () => {
    const now = 1_000_000;
    const stale = clock({ endsAt: now + 10_000, timeLeft: 25 * 60 });
    expect(advanceByClock(stale, now, config).next.timeLeft).toBe(10);
  });

  it('completes focus into a short break and pauses', () => {
    const now = 1_000_000;
    const { next, completed } = advanceByClock(
      clock({ timeLeft: 1, totalTime: 25 * 60, endsAt: now - 1 }),
      now,
      config
    );
    expect(completed).toBe('focus');
    expect(next.phase).toBe('shortBreak');
    expect(next.sessionsCompleted).toBe(1);
    expect(next.isRunning).toBe(false);
    expect(next.endsAt).toBeNull();
    expect(next.timeLeft).toBe(5 * 60);
    expect(next.totalTime).toBe(5 * 60);
  });

  it('serves a long break on the fourth completed focus session', () => {
    const now = 1_000_000;
    const { next } = advanceByClock(
      clock({ timeLeft: 1, sessionsCompleted: 3, endsAt: now - 1 }),
      now,
      config
    );
    expect(next.phase).toBe('longBreak');
    expect(next.sessionsCompleted).toBe(4);
    expect(next.totalTime).toBe(15 * 60);
  });

  it('returns to focus after a break without incrementing sessions', () => {
    const now = 1_000_000;
    const { next, completed } = advanceByClock(
      clock({ phase: 'shortBreak', timeLeft: 1, sessionsCompleted: 2, endsAt: now - 1 }),
      now,
      config
    );
    expect(completed).toBe('shortBreak');
    expect(next.phase).toBe('focus');
    expect(next.sessionsCompleted).toBe(2);
    expect(next.isRunning).toBe(false);
  });
});
