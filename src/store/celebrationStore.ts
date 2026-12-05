import { create } from 'zustand';

export type CelebrationKind = 'focus' | 'task';

export interface Celebration {
  id: number;
  kind: CelebrationKind;
  title?: string;
  minutes?: number;
}

interface CelebrationState {
  current: Celebration | null;
  celebrate: (input: { kind: CelebrationKind; title?: string; minutes?: number }) => void;
  dismiss: () => void;
}

let counter = 0;

export const useCelebrationStore = create<CelebrationState>((set) => ({
  current: null,
  celebrate: (input) => set({ current: { id: ++counter, ...input } }),
  dismiss: () => set({ current: null }),
}));
