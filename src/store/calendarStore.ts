import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CalendarEvent } from '../types';
import { emitOp, newOpId } from '../sync/opSink';
import { toRemoteEvent } from '../sync/mapping';

interface CalendarState {
  events: CalendarEvent[];
  addEvent: (event: Omit<CalendarEvent, 'id' | 'updatedAt'>) => CalendarEvent;
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;
  applyRemote: (events: CalendarEvent[]) => void;
  removeLocal: (id: string) => void;
  clearAll: () => void;
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `event-${Date.now()}`;

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      events: [],

      addEvent: (event) => {
        const created: CalendarEvent = {
          ...event,
          id: newId(),
          updatedAt: new Date(),
        };
        set((state) => ({ events: [...state.events, created] }));
        emitOp({
          opId: newOpId(),
          type: 'event.upsert',
          event: toRemoteEvent(created),
        });
        return created;
      },

      updateEvent: (id, updates) => {
        set((state) => ({
          events: state.events.map((event) =>
            event.id === id ? { ...event, ...updates, updatedAt: new Date() } : event,
          ),
        }));
        const updated = get().events.find((event) => event.id === id);
        if (updated) {
          emitOp({
            opId: newOpId(),
            type: 'event.upsert',
            event: toRemoteEvent(updated),
          });
        }
      },

      deleteEvent: (id) => {
        set((state) => ({ events: state.events.filter((event) => event.id !== id) }));
        emitOp({ opId: newOpId(), type: 'event.remove', eventId: id });
      },

      applyRemote: (remoteEvents) => {
        set((state) => {
          const map = new Map(state.events.map((event) => [event.id, event]));
          for (const event of remoteEvents) map.set(event.id, event);
          return { events: Array.from(map.values()) };
        });
      },

      removeLocal: (id) =>
        set((state) => ({ events: state.events.filter((event) => event.id !== id) })),

      clearAll: () => set({ events: [] }),
    }),
    { name: 'anantha-calendar-store', version: 1 },
  ),
);
