import { useState, useEffect, useCallback, useRef } from 'react';

export type FocusPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface FocusConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak?: number;
}

export interface PomodoroState {
  phase: FocusPhase;
  timeLeft: number;
  totalTime: number;
  isRunning: boolean;
  sessionsCompleted: number;
}

export type PhaseCompleteHandler = (completed: FocusPhase, next: PomodoroState) => void;

const DEFAULT_LONG_BREAK_EVERY = 4;

const clampMinutes = (value: number, min = 1, max = 180) => {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
};

export function minutesForPhase(phase: FocusPhase, config: FocusConfig): number {
  if (phase === 'shortBreak') return clampMinutes(config.shortBreakMinutes, 1, 60);
  if (phase === 'longBreak') return clampMinutes(config.longBreakMinutes, 1, 120);
  return clampMinutes(config.focusMinutes, 1, 180);
}

export function initialState(config: FocusConfig): PomodoroState {
  const total = minutesForPhase('focus', config) * 60;
  return {
    phase: 'focus',
    timeLeft: total,
    totalTime: total,
    isRunning: false,
    sessionsCompleted: 0,
  };
}

function nextPhase(state: PomodoroState, config: FocusConfig): FocusPhase {
  if (state.phase !== 'focus') return 'focus';
  const every = config.sessionsBeforeLongBreak ?? DEFAULT_LONG_BREAK_EVERY;
  return every > 0 && state.sessionsCompleted > 0 && state.sessionsCompleted % every === 0
    ? 'longBreak'
    : 'shortBreak';
}

/**
 * Advances the timer by one second. Pure so it can be unit tested.
 * Returns the next state plus the phase that just finished (if any).
 */
export function advanceTimer(
  state: PomodoroState,
  config: FocusConfig
): { next: PomodoroState; completed?: FocusPhase } {
  if (!state.isRunning) return { next: state };

  if (state.timeLeft > 1) {
    return { next: { ...state, timeLeft: state.timeLeft - 1 } };
  }

  const completed = state.phase;
  const sessionsCompleted =
    completed === 'focus' ? state.sessionsCompleted + 1 : state.sessionsCompleted;
  const phase = nextPhase({ ...state, sessionsCompleted }, config);
  const total = minutesForPhase(phase, config) * 60;

  return {
    next: {
      phase,
      timeLeft: total,
      totalTime: total,
      isRunning: false,
      sessionsCompleted,
    },
    completed,
  };
}

export const usePomodoro = (
  config: FocusConfig,
  onPhaseComplete?: PhaseCompleteHandler
) => {
  const [state, setState] = useState<PomodoroState>(() => initialState(config));

  const stateRef = useRef(state);
  stateRef.current = state;

  const configRef = useRef(config);
  configRef.current = config;

  const onCompleteRef = useRef(onPhaseComplete);
  onCompleteRef.current = onPhaseComplete;

  const { focusMinutes, shortBreakMinutes, longBreakMinutes } = config;

  // Reflect new durations immediately while the timer is idle.
  useEffect(() => {
    setState((prev) => {
      if (prev.isRunning) return prev;
      const fresh = initialState(configRef.current);
      return { ...fresh, sessionsCompleted: prev.sessionsCompleted };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMinutes, shortBreakMinutes, longBreakMinutes]);

  useEffect(() => {
    if (!state.isRunning) return;

    const interval = setInterval(() => {
      const { next, completed } = advanceTimer(stateRef.current, configRef.current);
      stateRef.current = next;
      setState(next);
      if (completed) onCompleteRef.current?.(completed, next);
    }, 1000);

    return () => clearInterval(interval);
  }, [state.isRunning]);

  const start = useCallback(() => {
    setState((prev) => (prev.isRunning ? prev : { ...prev, isRunning: true }));
  }, []);

  const pause = useCallback(() => {
    setState((prev) => (prev.isRunning ? { ...prev, isRunning: false } : prev));
  }, []);

  const reset = useCallback(() => {
    setState(initialState(configRef.current));
  }, []);

  const setPhase = useCallback((phase: FocusPhase) => {
    setState((prev) => {
      const total = minutesForPhase(phase, configRef.current) * 60;
      return {
        ...prev,
        phase,
        totalTime: total,
        timeLeft: total,
        isRunning: false,
      };
    });
  }, []);

  const skip = useCallback(() => {
    setState((prev) => {
      const phase = nextPhase(prev, configRef.current);
      const total = minutesForPhase(phase, configRef.current) * 60;
      return {
        ...prev,
        phase,
        totalTime: total,
        timeLeft: total,
        isRunning: false,
      };
    });
  }, []);

  const progress =
    state.totalTime > 0
      ? Math.min(100, Math.max(0, ((state.totalTime - state.timeLeft) / state.totalTime) * 100))
      : 0;

  return {
    ...state,
    progress,
    start,
    pause,
    reset,
    skip,
    setPhase,
    formattedTime: `${String(Math.floor(state.timeLeft / 60)).padStart(2, '0')}:${String(
      state.timeLeft % 60
    ).padStart(2, '0')}`,
  };
};
