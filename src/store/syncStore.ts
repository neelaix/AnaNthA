import { create } from 'zustand';

export type SyncStatus = 'idle' | 'syncing' | 'online' | 'offline' | 'error';

interface SyncState {
  status: SyncStatus;
  pendingOps: number;
  lastSyncedAt?: number;
  lastError?: string;
  pendingIds: Record<string, true>;
  setStatus: (status: SyncStatus) => void;
  setPending: (count: number) => void;
  addPendingId: (id: string) => void;
  removePendingId: (id: string) => void;
  markSynced: () => void;
  setError: (error?: string) => void;
}

export const useSyncStore = create<SyncState>()((set) => ({
  status: 'idle',
  pendingOps: 0,
  pendingIds: {},
  setStatus: (status) => set({ status }),
  setPending: (pendingOps) => set({ pendingOps }),
  addPendingId: (id) =>
    set((state) => ({ pendingIds: { ...state.pendingIds, [id]: true } })),
  removePendingId: (id) =>
    set((state) => {
      if (!state.pendingIds[id]) return state;
      const next = { ...state.pendingIds };
      delete next[id];
      return { pendingIds: next };
    }),
  markSynced: () =>
    set({ lastSyncedAt: Date.now(), lastError: undefined, status: 'online' }),
  setError: (lastError) => set({ lastError, status: lastError ? 'error' : 'online' }),
}));
