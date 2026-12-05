import type { ReminderConfig, RecurrenceRule } from '../types';

export interface RemoteTaskInput {
  taskId?: string;
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  categoryId?: string;
  tags?: string[];
  deadline?: number;
  startAt?: number;
  timezone?: string;
  completed?: boolean;
  completedAt?: number;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    endAt?: number;
    count?: number;
  };
  reminder?: ReminderConfig;
  parentTaskId?: string;
  occurrenceKey?: string;
  isRecurringInstance?: boolean;
  clientUpdatedAt?: number;
}

export interface RemoteCategoryInput {
  categoryId?: string;
  name: string;
  color: string;
  icon?: string;
  isCustom?: boolean;
  order?: number;
  clientUpdatedAt?: number;
}

export interface RemoteEventInput {
  eventId?: string;
  title: string;
  description?: string;
  startAt: number;
  endAt?: number;
  allDay?: boolean;
  location?: string;
  color?: string;
  timezone?: string;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    endAt?: number;
    count?: number;
  };
  clientUpdatedAt?: number;
}

export type SyncOp = {
  opId: string;
  type:
    | 'task.upsert'
    | 'task.complete'
    | 'task.remove'
    | 'category.upsert'
    | 'category.remove'
    | 'event.upsert'
    | 'event.remove';
  task?: RemoteTaskInput;
  category?: RemoteCategoryInput;
  event?: RemoteEventInput;
  taskId?: string;
  categoryId?: string;
  eventId?: string;
  completed?: boolean;
};

export interface RemoteTask {
  taskId: string;
  title: string;
  description?: string;
  notes?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  categoryId: string;
  tags: string[];
  deadline?: number;
  startAt?: number;
  timezone?: string;
  completed: boolean;
  completedAt?: number;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    endAt?: number;
    count?: number;
  };
  reminder?: ReminderConfig;
  parentTaskId?: string;
  occurrenceKey?: string;
  isRecurringInstance?: boolean;
  seq: number;
  version: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface RemoteCategory {
  categoryId: string;
  name: string;
  color: string;
  icon?: string;
  isCustom: boolean;
  order: number;
  seq: number;
  version: number;
  deletedAt?: number;
  updatedAt: number;
}

export interface RemoteEvent {
  eventId: string;
  title: string;
  description?: string;
  startAt: number;
  endAt?: number;
  allDay: boolean;
  location?: string;
  color?: string;
  timezone?: string;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    endAt?: number;
    count?: number;
  };
  seq: number;
  version: number;
  deletedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface RemoteFocus {
  sessionId: string;
  taskId?: string;
  kind: 'focus' | 'short-break' | 'long-break';
  startedAt: number;
  endedAt?: number;
  plannedMinutes: number;
  completed: boolean;
  seq: number;
  deletedAt?: number;
}

export interface RemoteSnapshot {
  serverTime: number;
  tasks: RemoteTask[];
  categories: RemoteCategory[];
  focus: RemoteFocus[];
  events: RemoteEvent[];
  preferences: Record<string, unknown> | null;
}

export type { RecurrenceRule };
