import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format, isSameDay } from 'date-fns';
import { Calendar as CalendarIcon, Plus } from 'lucide-react';
import { useTasks } from '../hooks/useTasks';
import { useUnifiedCalendar } from '../hooks/useUnifiedCalendar';
import { useCalendarStore } from '../store/calendarStore';
import { MonthlyCalendar, WeeklyCalendar, DailyCalendar } from '../components/calendar';
import EventForm from '../components/calendar/EventForm';
import { Card } from '../components/ui';
import Button from '../components/ui/Button';
import TaskForm from '../components/tasks/TaskForm';
import { Task, CalendarEvent } from '../types';
import DeleteConfirmDialog from '../components/tasks/DeleteConfirmDialog';
import { cn } from '../utils/cn';
import {
  CALENDAR_COLORS,
  CALENDAR_KINDS,
  CALENDAR_LABELS,
  type CalendarItemKind,
} from '../calendar/types';
import { itemsForDate, alpha } from '../calendar/utils';

const Calendar: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [calendarView, setCalendarView] = useState<'month' | 'week' | 'day'>('month');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEventFormOpen, setIsEventFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | undefined>();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | undefined>();
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeKinds, setActiveKinds] = useState<Set<CalendarItemKind>>(
    () => new Set(CALENDAR_KINDS),
  );

  const { getTasks, deleteTask } = useTasks();
  const events = useCalendarStore((state) => state.events);
  const { items } = useUnifiedCalendar();

  const visibleItems = useMemo(
    () => items.filter((item) => activeKinds.has(item.kind)),
    [items, activeKinds],
  );
  const selectedDateItems = useMemo(
    () => itemsForDate(visibleItems, selectedDate),
    [visibleItems, selectedDate],
  );

  const toggleKind = (kind: CalendarItemKind) => {
    setActiveKinds((previous) => {
      const next = new Set(previous);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };

  const openTask = (taskId?: string) => {
    if (!taskId) return;
    const task = getTasks().find((item) => item.id === taskId);
    if (!task) return;
    setEditingTask(task);
    setIsFormOpen(true);
  };

  const openEvent = (eventId?: string) => {
    if (!eventId) return;
    const event = events.find((item) => item.id === eventId);
    if (!event) return;
    setEditingEvent(event);
    setIsEventFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (taskToDelete) {
      setIsDeleting(true);
      try {
        deleteTask(taskToDelete.id);
        setDeleteConfirmOpen(false);
        setTaskToDelete(undefined);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleItemClick = (kind: CalendarItemKind, sourceId?: string) => {
    if (kind === 'task' || kind === 'deadline' || kind === 'reminder') openTask(sourceId);
    else if (kind === 'event') openEvent(sourceId);
  };

  const grouped = CALENDAR_KINDS.map((kind) => ({
    kind,
    entries: selectedDateItems.filter((item) => item.kind === kind),
  })).filter((group) => group.entries.length > 0);

  return (
    <motion.div
      className="p-6 md:p-8 max-w-7xl mx-auto w-full"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="mb-6 flex flex-wrap items-start justify-between gap-4"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-midnight-900 dark:text-midnight-50 mb-2 flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-lavender-600" />
            Calendar
          </h1>
          <p className="text-midnight-600 dark:text-midnight-400">
            Tasks, deadlines, reminders, events, focus sessions and festivals in one place
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditingEvent(undefined);
            setIsEventFormOpen(true);
          }}
        >
          New Event
        </Button>
      </motion.div>

      <motion.div
        className="mb-4 flex gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        {[
          { view: 'month' as const, label: 'Month' },
          { view: 'week' as const, label: 'Week' },
          { view: 'day' as const, label: 'Day' },
        ].map((option) => (
          <motion.button
            key={option.view}
            onClick={() => setCalendarView(option.view)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              'px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200',
              calendarView === option.view
                ? 'bg-gradient-to-r from-lavender-600 to-midnight-700 text-white shadow-lg'
                : 'bg-midnight-100 dark:bg-midnight-800 text-midnight-700 dark:text-midnight-300 hover:bg-midnight-200 dark:hover:bg-midnight-700',
            )}
          >
            {option.label}
          </motion.button>
        ))}
      </motion.div>

      <motion.div className="mb-6 flex flex-wrap gap-2">
        {CALENDAR_KINDS.map((kind) => {
          const active = activeKinds.has(kind);
          return (
            <button
              key={kind}
              onClick={() => toggleKind(kind)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                active
                  ? 'border-transparent text-white'
                  : 'border-midnight-300 dark:border-midnight-700 text-midnight-500 dark:text-midnight-400 opacity-60',
              )}
              style={active ? { backgroundColor: CALENDAR_COLORS[kind] } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? 'white' : CALENDAR_COLORS[kind] }}
              />
              {CALENDAR_LABELS[kind]}
            </button>
          );
        })}
      </motion.div>

      <motion.div
        key={calendarView}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {calendarView === 'month' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <MonthlyCalendar
                items={visibleItems}
                onDateClick={setSelectedDate}
                selectedDate={selectedDate}
              />
            </div>
            <div className="lg:col-span-1">
              <Card variant="glass" className="p-6 sticky top-6">
                <h2 className="text-lg font-semibold text-midnight-900 dark:text-midnight-50 mb-4">
                  {format(selectedDate, 'MMMM d, yyyy')}
                </h2>
                {grouped.length === 0 ? (
                  <p className="text-midnight-600 dark:text-midnight-400 text-sm py-8 text-center">
                    Nothing scheduled
                  </p>
                ) : (
                  <div className="space-y-4">
                    {grouped.map((group) => (
                      <div key={group.kind}>
                        <p className="text-xs font-semibold uppercase tracking-wide text-midnight-500 dark:text-midnight-400 mb-2 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: CALENDAR_COLORS[group.kind] }}
                          />
                          {CALENDAR_LABELS[group.kind]}
                        </p>
                        <div className="space-y-2">
                          {group.entries.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleItemClick(item.kind, item.sourceId)}
                              className={cn(
                                'w-full text-left p-2.5 rounded-lg transition-colors',
                                'hover:brightness-110',
                              )}
                              style={{
                                backgroundColor: alpha(item.color, 0.12),
                                borderLeft: `3px solid ${item.color}`,
                              }}
                            >
                              <p
                                className={cn(
                                  'text-sm font-medium text-midnight-900 dark:text-midnight-50',
                                  item.completed && 'line-through opacity-60',
                                )}
                              >
                                {item.title}
                              </p>
                              {item.timeLabel && (
                                <p className="text-xs text-midnight-600 dark:text-midnight-400 mt-0.5">
                                  {item.timeLabel}
                                </p>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}

        {calendarView === 'week' && (
          <WeeklyCalendar
            items={visibleItems}
            onDateClick={setSelectedDate}
            selectedDate={selectedDate}
          />
        )}

        {calendarView === 'day' && (
          <DailyCalendar
            items={visibleItems}
            selectedDate={selectedDate}
            onDateClick={setSelectedDate}
          />
        )}
      </motion.div>

      <TaskForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTask(undefined);
        }}
        editingTask={editingTask}
      />

      <EventForm
        isOpen={isEventFormOpen}
        onClose={() => {
          setIsEventFormOpen(false);
          setEditingEvent(undefined);
        }}
        editingEvent={editingEvent}
        defaultDate={selectedDate}
      />

      <DeleteConfirmDialog
        isOpen={deleteConfirmOpen}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteConfirmOpen(false);
          setTaskToDelete(undefined);
        }}
        taskTitle={taskToDelete?.title}
        isLoading={isDeleting}
      />
    </motion.div>
  );
};

export default Calendar;
