import { api } from '../../convex/_generated/api';
import { convex, convexEnabled } from '../lib/convex';
import { useWorkspaceStore } from '../store/workspaceStore';
import { useTaskStore } from '../store/taskStore';
import { useCalendarStore } from '../store/calendarStore';
import { useSyncStore } from '../store/syncStore';
import { useSettingsStore } from '../store/settingsStore';
import { setOpSink } from './opSink';
import { loadOutbox, putOutboxOp, removeOutboxOps } from './outbox';
import {
  fromRemoteCategory,
  fromRemoteEvent,
  fromRemoteTask,
  toRemoteCategory,
  toRemoteTask,
} from './mapping';
import { toRemoteEvent } from './mapping';
import type { RemoteSnapshot, SyncOp } from './types';

const PUSH_CHUNK = 40;
const BATCH_DELAY_MS = 600;

let started = false;
let flushing = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryAttempt = 0;

function auth() {
  const identity = useWorkspaceStore.getState().identity;
  if (!identity) return null;
  return {
    workspaceId: identity.workspaceId,
    deviceId: identity.deviceId,
    token: identity.token,
  };
}

function pendingKeyOf(op: SyncOp): string | undefined {
  return op.taskId ?? op.eventId ?? op.categoryId ?? op.task?.taskId ?? op.event?.eventId ?? op.category?.categoryId;
}

export async function flushOutbox(): Promise<void> {
  if (!convexEnabled || !convex) return;
  const credentials = auth();
  if (!credentials) return;
  if (flushing) return;
  flushing = true;
  const sync = useSyncStore.getState();
  sync.setStatus('syncing');

  try {
    const pending = await loadOutbox();
    if (pending.length === 0) {
      sync.setPending(0);
      sync.markSynced();
      retryAttempt = 0;
      return;
    }

    let remaining = pending;
    while (remaining.length > 0) {
      const chunk = remaining.slice(0, PUSH_CHUNK);
      const result = (await convex.mutation(api.sync.push, {
        ...credentials,
        ops: chunk as never,
      })) as { results: Array<{ opId: string; ok: boolean; error?: string }> };

      const finished: string[] = [];
      let firstError: string | undefined;
      for (const item of result.results) {
        if (item.ok) finished.push(item.opId);
        else firstError = item.error ?? firstError;
      }
      // Ops the server rejects are poisoned; drop them so the queue keeps moving.
      for (const item of chunk) {
        if (!finished.includes(item.opId)) finished.push(item.opId);
      }

      await removeOutboxOps(finished);
      for (const item of chunk) {
        const key = pendingKeyOf(item);
        if (key) sync.removePendingId(key);
      }
      remaining = remaining.slice(PUSH_CHUNK);

      if (firstError) sync.setError(firstError);
    }

    const left = await loadOutbox();
    sync.setPending(left.length);
    sync.markSynced();
    retryAttempt = 0;
  } catch (error) {
    sync.setStatus('offline');
    sync.setError(error instanceof Error ? error.message : 'Sync failed');
    scheduleRetry();
  } finally {
    flushing = false;
  }
}

function scheduleRetry(): void {
  if (retryTimer) return;
  const delay = Math.min(30_000, 1_000 * 2 ** retryAttempt);
  retryAttempt += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void flushOutbox();
  }, delay);
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushOutbox();
  }, BATCH_DELAY_MS);
}

function enqueueOp(op: SyncOp): void {
  const sync = useSyncStore.getState();
  const key = pendingKeyOf(op);
  if (key) sync.addPendingId(key);
  sync.setPending(sync.pendingOps + 1);
  void putOutboxOp(op);
  scheduleFlush();
}

export function applySnapshot(snapshot: RemoteSnapshot): void {
  const pending = useSyncStore.getState().pendingIds;
  const taskStore = useTaskStore.getState();
  const localTasks = new Map(taskStore.tasks.map((task) => [task.id, task]));

  for (const remote of snapshot.tasks) {
    if (pending[remote.taskId]) continue;
    if (remote.deletedAt) localTasks.delete(remote.taskId);
    else localTasks.set(remote.taskId, fromRemoteTask(remote));
  }

  const localCategories = new Map(taskStore.categories.map((cat) => [cat.id, cat]));
  for (const remote of snapshot.categories) {
    if (pending[remote.categoryId]) continue;
    if (remote.deletedAt) localCategories.delete(remote.categoryId);
    else localCategories.set(remote.categoryId, fromRemoteCategory(remote));
  }

  useTaskStore.setState({
    tasks: Array.from(localTasks.values()),
    categories: Array.from(localCategories.values()),
  });

  const localEvents = new Map(
    useCalendarStore.getState().events.map((event) => [event.id, event]),
  );
  for (const remote of snapshot.events) {
    if (pending[remote.eventId]) continue;
    if (remote.deletedAt) localEvents.delete(remote.eventId);
    else localEvents.set(remote.eventId, fromRemoteEvent(remote));
  }
  useCalendarStore.setState({ events: Array.from(localEvents.values()) });

  if (snapshot.preferences) {
    const prefs = snapshot.preferences as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    const keys = [
      'pushEnabled',
      'taskReminders',
      'deadlineAlerts',
      'dailyMotivation',
      'recurringReminders',
      'sound',
      'quietHoursEnabled',
      'quietHoursStart',
      'quietHoursEnd',
      'urgentBypassQuietHours',
      'dailyMotivationTime',
      'defaultReminderMinutes',
      'festivalRegion',
    ] as const;
    for (const key of keys) {
      if (prefs[key] !== undefined && prefs[key] !== null) {
        const target = key === 'sound' ? 'notificationSound' : key;
        patch[target] = prefs[key];
      }
    }
    if (Object.keys(patch).length > 0) {
      useSettingsStore.getState().updateSettings(patch as never);
    }
  }

  useSyncStore.getState().markSynced();
}

export async function recordFocusSession(
  minutes: number,
  taskId?: string,
  completed = true,
): Promise<void> {
  if (!convexEnabled || !convex) return;
  const credentials = auth();
  if (!credentials) return;
  const now = Date.now();
  try {
    await convex.mutation(api.focus.record, {
      ...credentials,
      sessionId:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `focus-${now}`,
      taskId,
      kind: 'focus',
      startedAt: now - minutes * 60_000,
      endedAt: now,
      plannedMinutes: minutes,
      completed,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  } catch {
    // Focus history is non-critical; keep the session local.
  }
}

let bootstrappedWorkspace: string | null = null;

export async function bootstrap(): Promise<void> {
  if (!convexEnabled || !convex) return;
  const credentials = auth();
  if (!credentials) return;
  if (bootstrappedWorkspace === credentials.workspaceId) return;
  bootstrappedWorkspace = credentials.workspaceId;

  const flagKey = `anantha-sync-migrated:${credentials.workspaceId}`;
  const already = typeof localStorage !== 'undefined' && localStorage.getItem(flagKey);
  const store = useTaskStore.getState();
  const events = useCalendarStore.getState().events;

  try {
    if (!already && store.tasks.length > 0) {
      for (let i = 0; i < store.tasks.length; i += 50) {
        await convex.mutation(api.tasks.bulkUpsert, {
          ...credentials,
          tasks: store.tasks.slice(i, i + 50).map(toRemoteTask),
        });
      }
    }
    if (!already && store.categories.length > 0) {
      await convex.mutation(api.categories.bulkUpsert, {
        ...credentials,
        categories: store.categories.map(toRemoteCategory),
      });
    }
    if (!already && events.length > 0) {
      await convex.mutation(api.events.bulkUpsert, {
        ...credentials,
        events: events.map(toRemoteEvent),
      });
    }
    if (typeof localStorage !== 'undefined') localStorage.setItem(flagKey, '1');
  } catch (error) {
    bootstrappedWorkspace = null;
    useSyncStore.getState().setStatus('offline');
    useSyncStore.getState().setError(
      error instanceof Error ? error.message : 'Initial sync failed',
    );
  }
}

export function initSync(): () => void {
  if (started) return () => undefined;
  started = true;
  setOpSink(enqueueOp);

  const onOnline = () => {
    useSyncStore.getState().setStatus('online');
    retryAttempt = 0;
    void flushOutbox();
  };
  const onOffline = () => useSyncStore.getState().setStatus('offline');
  const onVisible = () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      void flushOutbox();
    }
  };

  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisible);

  if (typeof navigator !== 'undefined') {
    useSyncStore.getState().setStatus(navigator.onLine ? 'online' : 'offline');
  }
  void flushOutbox();

  return () => {
    started = false;
    setOpSink(null);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisible);
    if (flushTimer) clearTimeout(flushTimer);
    if (retryTimer) clearTimeout(retryTimer);
  };
}
