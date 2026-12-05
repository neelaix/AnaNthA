import { isSameDay } from 'date-fns';
import type { CalendarItem } from './types';

export function itemsForDate(items: CalendarItem[], date: Date): CalendarItem[] {
  return items.filter((item) => {
    if (isSameDay(item.date, date)) return true;
    if (item.endDate && item.endDate > item.date) {
      return date >= startOfDay(item.date) && date <= startOfDay(item.endDate);
    }
    return false;
  });
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function alpha(hex: string, amount: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${amount})`;
}
