import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format, addDays, subDays, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import Button from '../ui/Button';
import { cn } from '../../utils/cn';
import type { CalendarItem } from '../../calendar/types';
import { CALENDAR_COLORS, CALENDAR_LABELS, CALENDAR_KINDS } from '../../calendar/types';
import { itemsForDate, alpha } from '../../calendar/utils';

interface DailyCalendarProps {
  items: CalendarItem[];
  selectedDate: Date;
  onDateClick: (date: Date) => void;
}

const DailyCalendar: React.FC<DailyCalendarProps> = ({ items, selectedDate, onDateClick }) => {
  const [currentDate, setCurrentDate] = useState(selectedDate);

  useEffect(() => setCurrentDate(selectedDate), [selectedDate]);

  const dayItems = itemsForDate(items, currentDate);
  const grouped = CALENDAR_KINDS.map((kind) => ({
    kind,
    entries: dayItems.filter((item) => item.kind === kind),
  })).filter((group) => group.entries.length > 0);

  const goToPreviousDay = () => {
    const next = subDays(currentDate, 1);
    setCurrentDate(next);
    onDateClick(next);
  };
  const goToNextDay = () => {
    const next = addDays(currentDate, 1);
    setCurrentDate(next);
    onDateClick(next);
  };
  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    onDateClick(today);
  };

  const isTodayDate = isToday(currentDate);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white dark:bg-midnight-900 rounded-2xl shadow-glass border border-midnight-200 dark:border-midnight-800 p-6 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <motion.button
          onClick={goToPreviousDay}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
        <div className="text-center flex-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <CalendarIcon className="w-5 h-5 text-lavender-600 dark:text-lavender-400" />
            <h2 className="text-2xl font-bold text-midnight-900 dark:text-midnight-50">
              {format(currentDate, 'MMMM d')}
            </h2>
          </div>
          <p className="text-sm text-midnight-600 dark:text-midnight-400">
            {format(currentDate, 'EEEE, yyyy')}
          </p>
          {isTodayDate && (
            <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold bg-lavender-100 dark:bg-lavender-900/30 text-lavender-700 dark:text-lavender-400">
              Today
            </span>
          )}
        </div>
        <motion.button
          onClick={goToNextDay}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-lg hover:bg-midnight-100 dark:hover:bg-midnight-800 transition-colors"
        >
          <ChevronRight className="w-5 h-5 text-midnight-700 dark:text-midnight-300" />
        </motion.button>
      </div>

      {!isTodayDate && (
        <div className="flex justify-center mb-6">
          <Button variant="ghost" size="sm" onClick={goToToday}>
            Go to Today
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {grouped.map((group) => (
          <motion.div key={group.kind} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h3 className="text-sm font-semibold text-midnight-900 dark:text-midnight-50 mb-3 flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: CALENDAR_COLORS[group.kind] }}
              />
              {CALENDAR_LABELS[group.kind]} ({group.entries.length})
            </h3>
            <div className="space-y-2">
              {group.entries.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border-l-4"
                  style={{
                    backgroundColor: alpha(item.color, 0.1),
                    borderLeftColor: item.color,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p
                      className={cn(
                        'font-medium text-sm',
                        item.completed
                          ? 'line-through text-midnight-500'
                          : 'text-midnight-900 dark:text-midnight-50',
                      )}
                    >
                      {item.title}
                    </p>
                    {item.timeLabel && (
                      <span className="text-xs text-midnight-600 dark:text-midnight-400">
                        {item.timeLabel}
                      </span>
                    )}
                  </div>
                  {item.detail && (
                    <p className="text-xs text-midnight-600 dark:text-midnight-400 mt-1 line-clamp-1">
                      {item.detail}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        {grouped.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="inline-block p-4 rounded-full bg-lavender-100 dark:bg-lavender-900/30 mb-4">
              <CalendarIcon className="w-8 h-8 text-lavender-600 dark:text-lavender-400" />
            </div>
            <p className="text-lg font-semibold text-midnight-900 dark:text-midnight-50 mb-2">
              Nothing scheduled
            </p>
            <p className="text-sm text-midnight-600 dark:text-midnight-400">
              {isTodayDate ? 'Enjoy the open space.' : 'Consider adding a task or event.'}
            </p>
          </motion.div>
        )}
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

export default DailyCalendar;
