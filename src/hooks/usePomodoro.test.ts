import { describe, expect, it } from 'vitest';
import {
  advanceTimer,
  initialState,
  minutesForPhase,
  type FocusConfig,
  type PomodoroState,
} from './usePomodoro';

const config: FocusConfig = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
};

const running = (overrides: Partial<PomodoroState> = {}): PomodoroState => ({
  ...initialState(config),
  isRunning: true,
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

  it('does not advance while paused', () => {
    const state = { ...initialState(config), isRunning: false };
    expect(advanceTimer(state, config).next).toBe(state);
  });

  it('ticks down by one second while running', () => {
    const { next, completed } = advanceTimer(running(), config);
    expect(completed).toBeUndefined();
    expect(next.timeLeft).toBe(25 * 60 - 1);
    expect(next.isRunning).toBe(true);
  });

  it('completes focus into a short break and pauses', () => {
    const { next, completed } = advanceTimer(
      running({ timeLeft: 1, totalTime: 25 * 60 }),
      config
    );
    expect(completed).toBe('focus');
    expect(next.phase).toBe('shortBreak');
    expect(next.sessionsCompleted).toBe(1);
    expect(next.isRunning).toBe(false);
    expect(next.timeLeft).toBe(5 * 60);
    expect(next.totalTime).toBe(5 * 60);
  });

  it('serves a long break every fourth focus session', () => {
    const { next } = advanceTimer(
      running({ timeLeft: 1, sessionsCompleted: 3 }),
      config
    );
    expect(next.phase).toBe('longBreak');
    expect(next.sessionsCompleted).toBe(4);
    expect(next.totalTime).toBe(15 * 60);
  });

  it('returns to focus after a break without incrementing sessions', () => {
    const { next, completed } = advanceTimer(
      running({ phase: 'shortBreak', timeLeft: 1, sessionsCompleted: 2 }),
      config
    );
    expect(completed).toBe('shortBreak');
    expect(next.phase).toBe('focus');
    expect(next.sessionsCompleted).toBe(2);
    expect(next.isRunning).toBe(false);
  });
});
