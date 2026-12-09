import { useEffect, useRef } from 'react';
import {
  usePomodoroStore,
  type FocusConfig,
} from '../store/pomodoroStore';

export type { FocusPhase, FocusConfig, PomodoroState, ClockState } from '../store/pomodoroStore';
export {
  advanceByClock,
  initialState,
  minutesForPhase,
  nextPhase,
} from '../store/pomodoroStore';

/**
 * Store-backed Pomodoro timer. State lives in a persisted global store, so the
 * countdown keeps running (and stays accurate) across page navigation and reloads.
 * It only restarts when the user explicitly hits Reset or starts a fresh session.
 */
export const usePomodoro = (config: FocusConfig) => {
  const state = usePomodoroStore();
  const configRef = useRef(config);
  configRef.current = config;

  const { focusMinutes, shortBreakMinutes, longBreakMinutes } = config;

  // Reflect new durations immediately while the timer is idle. Only runs when the
  // durations actually change — never on mount — so navigating back to the page
  // does not clobber a paused session that is persisted in the store.
  const prevDurations = useRef({ focusMinutes, shortBreakMinutes, longBreakMinutes });
  useEffect(() => {
    const prev = prevDurations.current;
    if (
      prev.focusMinutes !== focusMinutes ||
      prev.shortBreakMinutes !== shortBreakMinutes ||
      prev.longBreakMinutes !== longBreakMinutes
    ) {
      prevDurations.current = { focusMinutes, shortBreakMinutes, longBreakMinutes };
      usePomodoroStore.getState().syncConfig(configRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMinutes, shortBreakMinutes, longBreakMinutes]);

  const progress =
    state.totalTime > 0
      ? Math.min(100, Math.max(0, ((state.totalTime - state.timeLeft) / state.totalTime) * 100))
      : 0;

  return {
    phase: state.phase,
    timeLeft: state.timeLeft,
    totalTime: state.totalTime,
    isRunning: state.isRunning,
    sessionsCompleted: state.sessionsCompleted,
    selectedTaskId: state.selectedTaskId,
    progress,
    start: () => usePomodoroStore.getState().start(configRef.current),
    pause: () => usePomodoroStore.getState().pause(),
    reset: () => usePomodoroStore.getState().reset(configRef.current),
    skip: () => usePomodoroStore.getState().skip(configRef.current),
    setPhase: (phase: Parameters<typeof state.setPhase>[0]) =>
      usePomodoroStore.getState().setPhase(phase, configRef.current),
    setSelectedTaskId: (id: string | null) =>
      usePomodoroStore.getState().setSelectedTaskId(id),
    formattedTime: `${String(Math.floor(state.timeLeft / 60)).padStart(2, '0')}:${String(
      state.timeLeft % 60
    ).padStart(2, '0')}`,
  };
};
