import React from 'react';
import { Cloud, CloudOff, RefreshCw, Check } from 'lucide-react';
import { useSyncStore } from '../../store/syncStore';
import { flushOutbox } from '../../sync/engine';
import { convexEnabled } from '../../lib/convex';
import { cn } from '../../utils/cn';

const SyncStatus: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const status = useSyncStore((state) => state.status);
  const pending = useSyncStore((state) => state.pendingOps);
  const lastSyncedAt = useSyncStore((state) => state.lastSyncedAt);
  const lastError = useSyncStore((state) => state.lastError);

  if (!convexEnabled) return null;

  const online = status !== 'offline' && status !== 'error';
  const label =
    status === 'syncing'
      ? 'Syncing…'
      : status === 'offline'
        ? 'Offline'
        : status === 'error'
          ? 'Retrying'
          : pending > 0
            ? `${pending} pending`
            : 'Synced';

  const Icon = !online ? CloudOff : status === 'syncing' ? RefreshCw : pending > 0 ? Cloud : Check;

  return (
    <button
      type="button"
      onClick={() => void flushOutbox()}
      title={
        lastError ??
        (lastSyncedAt ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Sync')
      }
      className={cn(
        'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
        online
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
      )}
    >
      <Icon className={cn('h-3.5 w-3.5', status === 'syncing' && 'animate-spin')} />
      {!compact && <span>{label}</span>}
    </button>
  );
};

export default SyncStatus;
