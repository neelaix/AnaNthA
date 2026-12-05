export type CalendarItemKind =
  | 'task'
  | 'deadline'
  | 'reminder'
  | 'focus'
  | 'event'
  | 'festival';

export interface CalendarItem {
  id: string;
  kind: CalendarItemKind;
  title: string;
  date: Date;
  endDate?: Date;
  timeLabel?: string;
  color: string;
  sourceId?: string;
  completed?: boolean;
  detail?: string;
}

export const CALENDAR_COLORS: Record<CalendarItemKind, string> = {
  task: '#8b5cf6',
  deadline: '#ef4444',
  reminder: '#f59e0b',
  focus: '#14b8a6',
  event: '#3b82f6',
  festival: '#ec4899',
};

export const CALENDAR_LABELS: Record<CalendarItemKind, string> = {
  task: 'Tasks',
  deadline: 'Deadlines',
  reminder: 'Reminders',
  focus: 'Focus sessions',
  event: 'Events',
  festival: 'Festivals',
};

export const CALENDAR_KINDS: CalendarItemKind[] = [
  'task',
  'deadline',
  'reminder',
  'focus',
  'event',
  'festival',
];
