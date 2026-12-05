import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Coffee,
  Target,
  Moon,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { usePomodoro, type FocusPhase } from '../hooks/usePomodoro';
import { useTasks } from '../hooks/useTasks';
import { useSettings } from '../hooks/useSettings';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import TiltCard from '../components/visuals/TiltCard';
import { recordFocusSession } from '../sync/engine';
import { useCelebrationStore } from '../store/celebrationStore';
import { pushPreferences } from '../utils/preferences';

const PRESETS = [15, 25, 45, 60, 90];

const PHASE_META: Record<
  FocusPhase,
  { label: string; icon: React.ReactNode; hint: string }
> = {
  focus: { label: 'Focus', icon: <Target className="w-4 h-4" />, hint: 'One task. Total presence.' },
  shortBreak: { label: 'Short break', icon: <Coffee className="w-4 h-4" />, hint: 'Stretch, breathe, reset.' },
  longBreak: { label: 'Long break', icon: <Moon className="w-4 h-4" />, hint: 'Step away and recharge fully.' },
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(value) ? Math.round(value) : min));

const FocusMode: React.FC = () => {
  const {
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    soundEnabled,
    updateSettings,
  } = useSettings();
  const { getTasks } = useTasks();
  const celebrate = useCelebrationStore((state) => state.celebrate);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [draftFocus, setDraftFocus] = useState(focusMinutes);
  const [draftShort, setDraftShort] = useState(shortBreakMinutes);
  const [draftLong, setDraftLong] = useState(longBreakMinutes);

  useEffect(() => setDraftFocus(focusMinutes), [focusMinutes]);
  useEffect(() => setDraftShort(shortBreakMinutes), [shortBreakMinutes]);
  useEffect(() => setDraftLong(longBreakMinutes), [longBreakMinutes]);

  const tasks = getTasks().filter((t) => !t.completed);
  const selectedTask = selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) : null;

  function playSound() {
    if (!soundEnabled) return;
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

  const pomodoro = usePomodoro(
    { focusMinutes, shortBreakMinutes, longBreakMinutes },
    (completed) => {
      playSound();
      if (completed === 'focus') {
        celebrate({ kind: 'focus', minutes: focusMinutes });
        void recordFocusSession(focusMinutes, selectedTaskId ?? undefined, true);
      }
    }
  );

  const meta = PHASE_META[pomodoro.phase];
  const progress = pomodoro.progress;
  const circumference = 2 * Math.PI * 120;

  const applyDurations = (patch?: Partial<{ focus: number; short: number; long: number }>) => {
    const next = {
      focusMinutes: clamp(patch?.focus ?? draftFocus, 1, 180),
      shortBreakMinutes: clamp(patch?.short ?? draftShort, 1, 60),
      longBreakMinutes: clamp(patch?.long ?? draftLong, 1, 120),
    };
    setDraftFocus(next.focusMinutes);
    setDraftShort(next.shortBreakMinutes);
    setDraftLong(next.longBreakMinutes);
    updateSettings(next);
    void pushPreferences(next);
  };

  return (
    <div className="relative w-full min-h-full flex flex-col items-center justify-start px-6 py-10">
      <motion.div
        className="relative z-10 max-w-2xl w-full"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-midnight-900 dark:text-midnight-50 mb-2">
            {pomodoro.phase === 'focus' ? 'Focus Time' : 'Break Time'}
          </h1>
          <p className="text-midnight-500 dark:text-lavender-300 text-lg">{meta.hint}</p>
        </div>

        {/* Phase tabs */}
        <div className="mb-6 flex justify-center gap-2">
          {(Object.keys(PHASE_META) as FocusPhase[]).map((phase) => {
            const active = pomodoro.phase === phase;
            return (
              <button
                key={phase}
                type="button"
                onClick={() => pomodoro.setPhase(phase)}
                disabled={pomodoro.isRunning}
                className={[
                  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all',
                  active
                    ? 'bg-lavender-600 text-white shadow-lg shadow-lavender-500/40'
                    : 'bg-white/70 text-midnight-700 hover:bg-white dark:bg-midnight-900/70 dark:text-midnight-200 dark:hover:bg-midnight-800',
                  pomodoro.isRunning && !active ? 'opacity-50' : '',
                ].join(' ')}
              >
                {PHASE_META[phase].icon}
                {PHASE_META[phase].label}
              </button>
            );
          })}
        </div>

        <TiltCard intensity={6} className="mb-10">
          <Card
            variant="glass"
            hover={false}
            className="p-10 text-center bg-gradient-to-br from-white/95 to-lavender-50/90 dark:from-midnight-900/85 dark:to-lavender-900/30 border-2 border-lavender-500/30 shadow-[0_30px_60px_-20px_rgba(125,95,255,0.45)] backdrop-blur-xl"
          >
            <div className="relative w-64 h-64 mx-auto mb-6 [transform:translateZ(40px)]">
              <svg className="w-full h-full -rotate-90">
                <circle
                  cx="128"
                  cy="128"
                  r="120"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-midnight-200 dark:text-midnight-800"
                />
                <motion.circle
                  cx="128"
                  cy="128"
                  r="120"
                  fill="none"
                  stroke="url(#focusGradient)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: circumference * (1 - progress / 100) }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
                <defs>
                  <linearGradient id="focusGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#b8a8ff" />
                    <stop offset="100%" stopColor="#7d5fff" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-6xl font-bold font-mono text-midnight-900 drop-shadow-[0_2px_10px_rgba(125,95,255,0.35)] dark:text-lavender-200">
                  {pomodoro.formattedTime}
                </p>
                <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-midnight-500 dark:text-lavender-300/70">
                  {meta.label}
                </p>
              </div>
            </div>

            <p className="text-midnight-600 dark:text-lavender-200 text-lg">
              Sessions completed:{' '}
              <span className="font-bold text-lavender-600 dark:text-lavender-300">
                {pomodoro.sessionsCompleted}
              </span>
            </p>
          </Card>
        </TiltCard>

        {selectedTask && (
          <motion.div
            className="mb-8 p-4 rounded-xl bg-white/70 dark:bg-midnight-800/50 border border-lavender-500/30"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-sm text-midnight-500 dark:text-lavender-300 mb-1">Current focus task:</p>
            <p className="text-lg font-semibold text-midnight-900 dark:text-midnight-50 truncate">
              {selectedTask.title}
            </p>
          </motion.div>
        )}

        <div className="flex items-center justify-center gap-3 mb-8 flex-wrap">
          {pomodoro.isRunning ? (
            <Button variant="primary" size="lg" icon={<Pause className="w-5 h-5" />} onClick={pomodoro.pause}>
              Pause
            </Button>
          ) : (
            <Button variant="primary" size="lg" icon={<Play className="w-5 h-5" />} onClick={pomodoro.start}>
              Start
            </Button>
          )}
          <Button variant="secondary" size="lg" icon={<RotateCcw className="w-5 h-5" />} onClick={pomodoro.reset}>
            Reset
          </Button>
          <Button variant="secondary" size="lg" icon={<SkipForward className="w-5 h-5" />} onClick={pomodoro.skip}>
            Skip
          </Button>
        </div>

        <div className="flex justify-center mb-8">
          <Button variant="ghost" icon={<Settings2 className="w-4 h-4" />} onClick={() => setShowSettings((v) => !v)}>
            {showSettings ? 'Hide durations' : 'Customize durations'}
          </Button>
        </div>

        {showSettings && (
          <motion.div
            className="mb-8 p-6 rounded-2xl bg-white/70 dark:bg-midnight-900/70 border border-lavender-500/30 space-y-5"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <p className="text-sm font-medium text-midnight-700 dark:text-midnight-200 mb-2">Quick focus presets</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    disabled={pomodoro.isRunning}
                    onClick={() => applyDurations({ focus: minutes })}
                    className={[
                      'rounded-lg px-3 py-1.5 text-sm font-semibold transition-all',
                      focusMinutes === minutes
                        ? 'bg-lavender-600 text-white'
                        : 'bg-midnight-100 text-midnight-700 hover:bg-lavender-100 dark:bg-midnight-800 dark:text-midnight-200 dark:hover:bg-midnight-700',
                      pomodoro.isRunning ? 'opacity-50' : '',
                    ].join(' ')}
                  >
                    {minutes}m
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Focus (min)"
                type="number"
                min="1"
                max="180"
                value={draftFocus}
                disabled={pomodoro.isRunning}
                onChange={(e) => setDraftFocus(Number(e.target.value))}
              />
              <Input
                label="Short break (min)"
                type="number"
                min="1"
                max="60"
                value={draftShort}
                disabled={pomodoro.isRunning}
                onChange={(e) => setDraftShort(Number(e.target.value))}
              />
              <Input
                label="Long break (min)"
                type="number"
                min="1"
                max="120"
                value={draftLong}
                disabled={pomodoro.isRunning}
                onChange={(e) => setDraftLong(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-midnight-700 dark:text-midnight-300 mb-2">
                Focus task
              </label>
              <select
                value={selectedTaskId || ''}
                onChange={(e) => setSelectedTaskId(e.target.value || null)}
                className="input-field"
              >
                <option value="">None</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>

            <Button variant="secondary" fullWidth disabled={pomodoro.isRunning} onClick={() => applyDurations()}>
              Apply durations
            </Button>
          </motion.div>
        )}

        <div className="text-center text-sm text-midnight-500 dark:text-lavender-300/80">
          <p className="inline-flex items-center gap-1">
            <Sparkles className="w-4 h-4" /> Finish a session to unlock a little celebration.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default FocusMode;
