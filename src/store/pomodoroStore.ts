import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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

export interface ClockState extends PomodoroState {
  endsAt: number | null;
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

export function nextPhase(state: PomodoroState, config: FocusConfig): FocusPhase {
  if (state.phase !== 'focus') return 'focus';
  const every = config.sessionsBeforeLongBreak ?? DEFAULT_LONG_BREAK_EVERY;
  return every > 0 && state.sessionsCompleted > 0 && state.sessionsCompleted % every === 0
    ? 'longBreak'
    : 'shortBreak';
}

/**
 * Advances the timer based on an absolute deadline (`endsAt`) rather than counting
 * ticks, so the remaining time stays accurate across navigation, reloads and
 * background tabs. Pure so it can be unit tested. Returns the next state plus the
 * phase that just finished (if any).
 */
export function advanceByClock(
  state: ClockState,
  now: number,
  config: FocusConfig
): { next: ClockState; completed?: FocusPhase } {
  if (!state.isRunning || state.endsAt == null) return { next: state };

  const remaining = Math.max(0, Math.ceil((state.endsAt - now) / 1000));
  if (remaining > 0) {
    if (remaining === state.timeLeft) return { next: state };
    return { next: { ...state, timeLeft: remaining } };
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
      endsAt: null,
    },
    completed,
  };
}

interface PomodoroStoreState extends ClockState {
  selectedTaskId: string | null;
  start: (config: FocusConfig) => void;
  pause: () => void;
  reset: (config: FocusConfig) => void;
  skip: (config: FocusConfig) => void;
  setPhase: (phase: FocusPhase, config: FocusConfig) => void;
  setSelectedTaskId: (id: string | null) => void;
  syncConfig: (config: FocusConfig) => void;
  advance: (now: number, config: FocusConfig) => FocusPhase | undefined;
}

const DEFAULT_CONFIG: FocusConfig = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
};

export const usePomodoroStore = create<PomodoroStoreState>()(
  persist(
    (set, get) => {
      const base = initialState(DEFAULT_CONFIG);
      return {
        ...base,
        endsAt: null,
        selectedTaskId: null,

        start: (config) => {
          const state = get();
          if (state.isRunning) return;
          const total = minutesForPhase(state.phase, config) * 60;
          const timeLeft = state.timeLeft > 0 ? state.timeLeft : total;
          set({
            isRunning: true,
            timeLeft,
            totalTime: state.totalTime > 0 ? state.totalTime : total,
            endsAt: Date.now() + timeLeft * 1000,
          });
        },

        pause: () => {
          const state = get();
          if (!state.isRunning || state.endsAt == null) return;
          const remaining = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
          set({ isRunning: false, endsAt: null, timeLeft: remaining });
        },

        reset: (config) => {
          set({ ...initialState(config), endsAt: null });
        },

        skip: (config) => {
          const state = get();
          const phase = nextPhase(state, config);
          const total = minutesForPhase(phase, config) * 60;
          set({ phase, totalTime: total, timeLeft: total, isRunning: false, endsAt: null });
        },

        setPhase: (phase, config) => {
          const total = minutesForPhase(phase, config) * 60;
          set({ phase, totalTime: total, timeLeft: total, isRunning: false, endsAt: null });
        },

        setSelectedTaskId: (id) => set({ selectedTaskId: id }),

        syncConfig: (config) => {
          const state = get();
          if (state.isRunning) return;
          const fresh = initialState(config);
          set({ ...fresh, sessionsCompleted: state.sessionsCompleted, endsAt: null });
        },

        advance: (now, config) => {
          const current = get();
          const { next, completed } = advanceByClock(current, now, config);
          if (next !== current) {
            set({
              phase: next.phase,
              timeLeft: next.timeLeft,
              totalTime: next.totalTime,
              isRunning: next.isRunning,
              sessionsCompleted: next.sessionsCompleted,
              endsAt: next.endsAt,
            });
          }
          return completed;
        },
      };
    },
    {
      name: 'anantha-pomodoro-store',
      partialize: (state) => ({
        phase: state.phase,
        timeLeft: state.timeLeft,
        totalTime: state.totalTime,
        isRunning: state.isRunning,
        sessionsCompleted: state.sessionsCompleted,
        endsAt: state.endsAt,
        selectedTaskId: state.selectedTaskId,
      }),
    }
  )
);
