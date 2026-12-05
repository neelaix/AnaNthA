import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  subWeeks,
  isToday,
  isSameDay,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';
import { cn } from '../../utils/cn';
import type { CalendarItem } from '../../calendar/types';
import { CALENDAR_COLORS, CALENDAR_LABELS, CALENDAR_KINDS } from '../../calendar/types';
import { itemsForDate, alpha } from '../../calendar/utils';

interface WeeklyCalendarProps {
  items: CalendarItem[];
  onDateClick: (date: Date) => void;
  selectedDate?: Date;
}

const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  items,
  onDateClick,
  selectedDate,
}) => {
  const [currentWeekStart, setCurrentWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 }),
  );

  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: currentWeekStart, end: weekEnd });
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white dark:bg-midnight-900 rounded-2xl shadow-glass border border-midnight-200 dark:border-midnight-800 p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <motion.button
          onClick={() => setCurrentWeekStart(subWeeks(currentWeekStart, 1))}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
        <div className="text-center flex-1">
          <h2 className="text-2xl font-bold text-midnight-900 dark:text-midnight-50">
            Week of {format(currentWeekStart, 'MMM d')}
          </h2>
          <p className="text-sm text-midnight-600 dark:text-midnight-400 mt-1">
            {format(currentWeekStart, 'yyyy')}
          </p>
        </div>
        <motion.button
          onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, 1))}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
      </div>

      <div className="flex justify-center mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }))}
        >
          This Week
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {days.map((day, dayIndex) => {
          const isTodayDate = isToday(day);
          const isSelectedDay = selectedDate && isSameDay(day, selectedDate);
          const dayItems = itemsForDate(items, day);
          return (
            <motion.div
              key={day.toISOString()}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: dayIndex * 0.05 }}
              className={cn(
                'rounded-xl p-4 border-2 transition-all duration-200 cursor-pointer flex flex-col',
                isSelectedDay
                  ? 'border-lavender-600 bg-lavender-50 dark:bg-midnight-800'
                  : isTodayDate
                    ? 'border-lavender-400 bg-midnight-50 dark:bg-midnight-800 shadow-lg'
                    : 'border-midnight-200 dark:border-midnight-700 bg-midnight-100 dark:bg-midnight-800/50 hover:border-lavender-300 dark:hover:border-lavender-500',
              )}
              onClick={() => onDateClick(day)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="mb-3 pb-3 border-b border-midnight-200 dark:border-midnight-700">
                <p className="text-xs font-semibold text-midnight-600 dark:text-midnight-400 uppercase tracking-wider">
                  {dayNames[dayIndex]}
                </p>
                <p
                  className={cn(
                    'text-lg font-bold mt-1',
                    isTodayDate
                      ? 'text-lavender-600 dark:text-lavender-400'
                      : 'text-midnight-900 dark:text-midnight-50',
                  )}
                >
                  {format(day, 'd')}
                </p>
              </div>

              <div className="flex-1">
                {dayItems.length === 0 ? (
                  <p className="text-xs text-midnight-500 dark:text-midnight-500 text-center py-4">
                    Nothing scheduled
                  </p>
                ) : (
                  <div className="space-y-1">
                    {dayItems.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className="text-xs px-2 py-1 rounded truncate border-l-2"
                        style={{
                          backgroundColor: alpha(item.color, 0.14),
                          borderColor: item.color,
                          color: item.color,
                        }}
                        title={`${CALENDAR_LABELS[item.kind]}: ${item.title}`}
                      >
                        {item.title}
                      </div>
                    ))}
                    {dayItems.length > 4 && (
                      <p className="text-xs text-midnight-500 dark:text-midnight-400 px-2 py-1">
                        +{dayItems.length - 4} more
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-6 pt-6 border-t border-midnight-200 dark:border-midnight-800 text-xs">
        {CALENDAR_KINDS.map((kind) => (
          <div key={kind} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CALENDAR_COLORS[kind] }} />
            <span className="text-midnight-600 dark:text-midnight-400">{CALENDAR_LABELS[kind]}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default WeeklyCalendar;
