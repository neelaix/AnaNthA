import { useEffect } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { convexEnabled } from '../lib/convex';
import { useWorkspaceStore } from '../store/workspaceStore';
import { applySnapshot, bootstrap, initSync } from '../sync/engine';
import type { RemoteSnapshot } from '../sync/types';

export const useConvexSync = () => {
  const identity = useWorkspaceStore((state) => state.identity);
  const ready = useWorkspaceStore((state) => state.ready);

  useEffect(() => {
    if (!convexEnabled) return;
    void useWorkspaceStore.getState().ensure();
    return initSync();
  }, []);

  useEffect(() => {
    if (!convexEnabled || !ready || !identity) return;
    void bootstrap();
  }, [ready, identity]);

  const args =
    identity && ready
      ? {
          workspaceId: identity.workspaceId,
          deviceId: identity.deviceId,
          token: identity.token,
        }
      : 'skip';

  const snapshot = useQuery(api.sync.snapshot, args as never) as RemoteSnapshot | undefined;

  useEffect(() => {
    if (snapshot) applySnapshot(snapshot);
  }, [snapshot]);
};
