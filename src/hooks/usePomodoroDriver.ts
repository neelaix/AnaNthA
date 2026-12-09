import { useEffect } from 'react';
import { usePomodoroStore, type FocusConfig } from '../store/pomodoroStore';
import { useSettingsStore } from '../store/settingsStore';
import { useCelebrationStore } from '../store/celebrationStore';
import { recordFocusSession } from '../sync/engine';

function playSound(enabled: boolean) {
  if (!enabled) return;
  try {
    const audioContext = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 720;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.6);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.6);
  } catch {
    /* ignore audio errors */
  }
}

function configFromSettings(): FocusConfig {
  const { focusMinutes, shortBreakMinutes, longBreakMinutes } = useSettingsStore.getState();
  return { focusMinutes, shortBreakMinutes, longBreakMinutes };
}

/**
 * Global driver for the focus timer. Mounted once at the app root so the countdown
 * keeps advancing (and logs completions) even when the user is on another page.
 */
export const usePomodoroDriver = () => {
  const isRunning = usePomodoroStore((state) => state.isRunning);
  const advance = usePomodoroStore((state) => state.advance);

  useEffect(() => {
    const tick = () => {
      const completed = advance(Date.now(), configFromSettings());
      if (!completed) return;

      const settings = useSettingsStore.getState();
      playSound(settings.soundEnabled);

      if (completed === 'focus') {
        const minutes = settings.focusMinutes;
        const selectedTaskId = usePomodoroStore.getState().selectedTaskId;
        useCelebrationStore.getState().celebrate({ kind: 'focus', minutes });
        void recordFocusSession(minutes, selectedTaskId ?? undefined, true);
      }
    };

    // Catch up immediately (e.g. rehydrated after reload or coming back into view).
    tick();
    if (!isRunning) return;

    const interval = window.setInterval(tick, 1000);
    const sync = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
    };
  }, [isRunning, advance]);
};
