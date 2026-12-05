import { useEffect, useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { convexEnabled } from '../lib/convex';
import { useTaskStore } from '../store/taskStore';
import { useCalendarStore } from '../store/calendarStore';
import { useWorkspaceStore } from '../store/workspaceStore';
import { useSettingsStore } from '../store/settingsStore';
import { CALENDAR_COLORS, type CalendarItem } from '../calendar/types';
import type { Festival } from '../types';

const authArgs = () => {
  const identity = useWorkspaceStore.getState().identity;
  if (!identity) return 'skip';
  return {
    workspaceId: identity.workspaceId,
    deviceId: identity.deviceId,
    token: identity.token,
  };
};

const toTimeLabel = (value: Date) =>
  value.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export const useUnifiedCalendar = () => {
  const tasks = useTaskStore((state) => state.tasks);
  const events = useCalendarStore((state) => state.events);
  const identity = useWorkspaceStore((state) => state.identity);
  const ready = useWorkspaceStore((state) => state.ready);
  const region = useSettingsStore((state) => state.festivalRegion);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const year = now.getFullYear();
  const auth = identity && ready ? authArgs() : 'skip';
  const regionArg = region?.trim().toUpperCase() || undefined;

  const thisYear = useQuery(
    api.festivals.list,
    convexEnabled ? { year, region: regionArg } : 'skip',
  ) as { festivals: Festival[] } | undefined;
  const nextYear = useQuery(
    api.festivals.list,
    convexEnabled ? { year: year + 1, region: regionArg } : 'skip',
  ) as { festivals: Festival[] } | undefined;
  const reminders = useQuery(api.reminders.list, auth as never) as
    | Array<{
        reminderId: string;
        taskId: string;
        title: string;
        body: string;
        fireAt: number;
      }>
    | undefined;
  const focus = useQuery(api.focus.list, auth as never) as
    | Array<{
        sessionId: string;
        taskId?: string;
        kind: 'focus' | 'short-break' | 'long-break';
        startedAt: number;
        plannedMinutes: number;
        completed: boolean;
      }>
    | undefined;

  const items: CalendarItem[] = [];

  for (const task of tasks) {
    if (!task.deadline) continue;
    const date = new Date(task.deadline);
    if (Number.isNaN(date.getTime())) continue;
    items.push({
      id: `task:${task.id}`,
      kind: 'task',
      title: task.title,
      date,
      timeLabel: task.time,
      color: CALENDAR_COLORS.task,
      sourceId: task.id,
      completed: task.completed,
      detail: task.description,
    });
    if (!task.completed && (task.priority === 'high' || task.priority === 'urgent')) {
      items.push({
        id: `deadline:${task.id}`,
        kind: 'deadline',
        title: `${task.priority === 'urgent' ? 'Urgent' : 'High priority'} deadline`,
        date,
        timeLabel: task.time,
        color: CALENDAR_COLORS.deadline,
        sourceId: task.id,
        detail: task.title,
      });
    }
  }

  for (const event of events) {
    const start = new Date(event.startAt);
    items.push({
      id: `event:${event.id}`,
      kind: 'event',
      title: event.title,
      date: start,
      endDate: event.endAt ? new Date(event.endAt) : undefined,
      timeLabel: event.allDay ? 'All day' : toTimeLabel(start),
      color: CALENDAR_COLORS.event,
      sourceId: event.id,
      detail: event.location ?? event.description,
    });
  }

  for (const reminder of reminders ?? []) {
    const date = new Date(reminder.fireAt);
    items.push({
      id: `reminder:${reminder.reminderId}`,
      kind: 'reminder',
      title: reminder.title,
      date,
      timeLabel: toTimeLabel(date),
      color: CALENDAR_COLORS.reminder,
      sourceId: reminder.taskId,
      detail: reminder.body,
    });
  }

  for (const session of focus ?? []) {
    if (session.kind && session.kind !== 'focus') continue;
    const date = new Date(session.startedAt);
    items.push({
      id: `focus:${session.sessionId}`,
      kind: 'focus',
      title: `Focus · ${session.plannedMinutes}m`,
      date,
      timeLabel: toTimeLabel(date),
      color: CALENDAR_COLORS.focus,
      sourceId: session.taskId,
      completed: session.completed,
    });
  }

  for (const festival of [...(thisYear?.festivals ?? []), ...(nextYear?.festivals ?? [])]) {
    const [y, m, d] = festival.date.split('-').map(Number);
    items.push({
      id: `festival:${festival.id}:${festival.date}`,
      kind: 'festival',
      title: festival.name,
      date: new Date(y, m - 1, d),
      timeLabel: festival.holidayType === 'gazetted' ? 'Public holiday' : undefined,
      color: CALENDAR_COLORS.festival,
      detail: `${festival.type}${festival.religion ? ` · ${festival.religion}` : ''}`,
    });
  }

  items.sort((a, b) => a.date.getTime() - b.date.getTime());

  return { items, loading: !identity };
};
