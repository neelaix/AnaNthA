import type { Category, RecurrenceRule, Task } from '../types';
import type {
  RemoteCategory,
  RemoteCategoryInput,
  RemoteEvent,
  RemoteEventInput,
  RemoteTask,
  RemoteTaskInput,
} from './types';

const pad = (value: number) => String(value).padStart(2, '0');

export function timeFromDeadline(deadline?: Date): string | undefined {
  if (!deadline) return undefined;
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return undefined;
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toRemoteRecurrence(rule?: RecurrenceRule) {
  if (!rule) return undefined;
  const frequency =
    rule.frequency === 'custom' ? 'yearly' : rule.frequency;
  return {
    frequency,
    interval: rule.interval,
    daysOfWeek: rule.daysOfWeek,
    endAt: rule.endDate ? new Date(rule.endDate).getTime() : undefined,
    count: rule.maxOccurrences,
  } as NonNullable<RemoteTaskInput['recurrence']>;
}

function fromRemoteRecurrence(rule?: RemoteTask['recurrence']): RecurrenceRule | undefined {
  if (!rule) return undefined;
  return {
    frequency: rule.frequency,
    interval: rule.interval,
    daysOfWeek: rule.daysOfWeek,
    endDate: rule.endAt ? new Date(rule.endAt) : undefined,
    maxOccurrences: rule.count,
  };
}

export function toRemoteTask(task: Task): RemoteTaskInput {
  return {
    taskId: task.id,
    title: task.title,
    description: task.description,
    priority: task.priority,
    categoryId: task.category,
    tags: task.tags ?? [],
    deadline: task.deadline ? new Date(task.deadline).getTime() : undefined,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    completed: task.completed,
    completedAt: task.completedAt ? new Date(task.completedAt).getTime() : undefined,
    recurrence: toRemoteRecurrence(task.recurrence),
    reminder: task.reminder,
    clientUpdatedAt: task.updatedAt ? new Date(task.updatedAt).getTime() : Date.now(),
  };
}

export function fromRemoteTask(remote: RemoteTask): Task {
  return {
    id: remote.taskId,
    title: remote.title,
    description: remote.description,
    priority: remote.priority,
    category: remote.categoryId,
    tags: remote.tags ?? [],
    deadline: remote.deadline ? new Date(remote.deadline) : undefined,
    time: timeFromDeadline(remote.deadline ? new Date(remote.deadline) : undefined),
    completed: remote.completed,
    completedAt: remote.completedAt ? new Date(remote.completedAt) : undefined,
    recurrence: fromRemoteRecurrence(remote.recurrence),
    createdAt: new Date(remote.createdAt),
    updatedAt: new Date(remote.updatedAt),
    reminder: remote.reminder,
  };
}

export function toRemoteCategory(category: Category): RemoteCategoryInput {
  return {
    categoryId: category.id,
    name: category.name,
    color: category.color,
    icon: category.icon,
    isCustom: category.isCustom,
    clientUpdatedAt: Date.now(),
  };
}

export function fromRemoteCategory(remote: RemoteCategory): Category {
  return {
    id: remote.categoryId,
    name: remote.name,
    color: remote.color,
    icon: remote.icon,
    isCustom: remote.isCustom,
  };
}

export function toRemoteEvent(event: {
  id: string;
  title: string;
  description?: string;
  startAt: Date;
  endAt?: Date;
  allDay: boolean;
  location?: string;
  color?: string;
}): RemoteEventInput {
  return {
    eventId: event.id,
    title: event.title,
    description: event.description,
    startAt: new Date(event.startAt).getTime(),
    endAt: event.endAt ? new Date(event.endAt).getTime() : undefined,
    allDay: event.allDay,
    location: event.location,
    color: event.color,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    clientUpdatedAt: Date.now(),
  };
}

export function fromRemoteEvent(remote: RemoteEvent) {
  return {
    id: remote.eventId,
    title: remote.title,
    description: remote.description,
    startAt: new Date(remote.startAt),
    endAt: remote.endAt ? new Date(remote.endAt) : undefined,
    allDay: remote.allDay,
    location: remote.location,
    color: remote.color,
    updatedAt: new Date(remote.updatedAt),
  };
}
