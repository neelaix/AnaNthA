import React, { useEffect, useState } from 'react';
import { Button, Input, Textarea } from '../ui';
import Modal from '../ui/Modal';
import { useCalendarStore } from '../../store/calendarStore';
import type { CalendarEvent } from '../../types';

interface EventFormProps {
  isOpen: boolean;
  onClose: () => void;
  editingEvent?: CalendarEvent;
  defaultDate?: Date;
}

const pad = (value: number) => String(value).padStart(2, '0');
const toDateInput = (date?: Date) =>
  date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '';
const toTimeInput = (date?: Date) =>
  date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '';

const EventForm: React.FC<EventFormProps> = ({ isOpen, onClose, editingEvent, defaultDate }) => {
  const addEvent = useCalendarStore((state) => state.addEvent);
  const updateEvent = useCalendarStore((state) => state.updateEvent);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDate(toDateInput(editingEvent.startAt));
      setStartTime(toTimeInput(editingEvent.startAt));
      setEndTime(editingEvent.endAt ? toTimeInput(editingEvent.endAt) : '');
      setAllDay(editingEvent.allDay);
      setLocation(editingEvent.location ?? '');
      setDescription(editingEvent.description ?? '');
    } else {
      setTitle('');
      setDate(toDateInput(defaultDate ?? new Date()));
      setStartTime('09:00');
      setEndTime('');
      setAllDay(false);
      setLocation('');
      setDescription('');
    }
    setError('');
  }, [isOpen, editingEvent, defaultDate]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Event title is required');
      return;
    }
    if (!date) {
      setError('Pick a date');
      return;
    }
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = allDay ? [0, 0] : startTime.split(':').map(Number);
    const startAt = new Date(year, month - 1, day, hours || 0, minutes || 0);
    let endAt: Date | undefined;
    if (!allDay && endTime) {
      const [eh, em] = endTime.split(':').map(Number);
      endAt = new Date(year, month - 1, day, eh || 0, em || 0);
    }

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      startAt,
      endAt,
      allDay,
      location: location.trim() || undefined,
    };

    if (editingEvent) {
      updateEvent(editingEvent.id, payload);
    } else {
      addEvent({ ...payload, color: '#3b82f6' });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingEvent ? 'Edit Event' : 'New Event'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            {editingEvent ? 'Update' : 'Create'} Event
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event name"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input
            label="Start"
            type="time"
            value={startTime}
            disabled={allDay}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label="End"
            type="time"
            value={endTime}
            disabled={allDay}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-midnight-700 dark:text-midnight-300">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
          All day
        </label>
        <Input
          label="Location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Optional"
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </form>
    </Modal>
  );
};

export default EventForm;
