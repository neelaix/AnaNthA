import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';
import { cn } from '../../utils/cn';
import type { CalendarItem } from '../../calendar/types';
import { CALENDAR_COLORS, CALENDAR_LABELS, CALENDAR_KINDS } from '../../calendar/types';
import { itemsForDate, alpha } from '../../calendar/utils';

interface MonthlyCalendarProps {
  items: CalendarItem[];
  onDateClick: (date: Date) => void;
  selectedDate?: Date;
}

const MonthlyCalendar: React.FC<MonthlyCalendarProps> = ({
  items,
  onDateClick,
  selectedDate,
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white dark:bg-midnight-900 rounded-2xl shadow-glass border border-midnight-200 dark:border-midnight-800 p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <motion.button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
        <div className="text-center flex-1">
          <h2 className="text-2xl font-bold text-midnight-900 dark:text-midnight-50">
            {format(currentMonth, 'MMMM')}
          </h2>
          <p className="text-sm text-midnight-600 dark:text-midnight-400 mt-1">
            {format(currentMonth, 'yyyy')}
          </p>
        </div>
        <motion.button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
      </div>

      <div className="flex justify-center mb-4">
        <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())}>
          Today
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-4">
        {weekDays.map((day) => (
          <div
            key={day}
            className="text-center text-sm font-semibold text-midnight-600 dark:text-midnight-400 py-2"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {weeks.map((week, weekIndex) => (
          <motion.div
            key={weekIndex}
            className="grid grid-cols-7 gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: weekIndex * 0.05 }}
          >
            {week.map((day) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isSelectedDay = selectedDate && isSameDay(day, selectedDate);
              const isTodayDate = isToday(day);
              const dayItems = itemsForDate(items, day);
              const kinds = Array.from(new Set(dayItems.map((item) => item.kind)));

              return (
                <motion.button
                  key={day.toISOString()}
                  onClick={() => onDateClick(day)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className={cn(
                    'aspect-square rounded-lg p-1.5 transition-all duration-200 flex flex-col items-center justify-start text-xs font-medium relative',
                    isSelectedDay
                      ? 'bg-gradient-to-br from-lavender-600 to-midnight-700 text-white ring-2 ring-lavender-400'
                      : isCurrentMonth
                        ? isTodayDate
                          ? 'bg-midnight-100 dark:bg-midnight-800 text-midnight-900 dark:text-midnight-50 border-2 border-lavender-600'
                          : 'bg-midnight-100 dark:bg-midnight-800 text-midnight-900 dark:text-midnight-50 hover:bg-midnight-200 dark:hover:bg-midnight-700'
                        : 'bg-transparent text-midnight-300 dark:text-midnight-700',
                  )}
                >
                  <span className="font-semibold">{format(day, 'd')}</span>
                  {isCurrentMonth && dayItems.length > 0 && (
                    <div className="mt-1 flex flex-wrap justify-center gap-0.5 max-w-full">
                      {kinds.slice(0, 4).map((kind) => (
                        <span
                          key={kind}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: CALENDAR_COLORS[kind] }}
                          title={CALENDAR_LABELS[kind]}
                        />
                      ))}
                    </div>
                  )}
                  {isCurrentMonth && dayItems.length > 0 && (
                    <span className="text-[10px] mt-0.5 px-1 rounded bg-midnight-200 dark:bg-midnight-700 text-midnight-700 dark:text-midnight-200 font-semibold">
                      {dayItems.length}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-6 pt-6 border-t border-midnight-200 dark:border-midnight-800 text-xs">
        {CALENDAR_KINDS.map((kind) => (
          <div key={kind} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CALENDAR_COLORS[kind] }} />
            <span className="text-midnight-600 dark:text-midnight-400">{CALENDAR_LABELS[kind]}</span>
          </div>
        ))}
      </div>
      <div className="sr-only" aria-hidden style={{ background: alpha(CALENDAR_COLORS.task, 0.2) }} />
    </motion.div>
  );
};

export default MonthlyCalendar;
