import type { SyncOp } from './types';

type Sink = (op: SyncOp) => void;

let sink: Sink | null = null;

export function setOpSink(next: Sink | null): void {
  sink = next;
}

export function emitOp(op: SyncOp): void {
  if (!sink) return;
  try {
    sink(op);
  } catch (error) {
    console.warn('Could not queue sync operation', error);
  }
}

export function newOpId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
