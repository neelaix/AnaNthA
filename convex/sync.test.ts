import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { hashToken } from './lib/auth';

const modules = import.meta.glob('./**/*.ts');

type SyncContext = {
  workspaceId: string;
  deviceA: { deviceId: string; token: string };
  deviceB: { deviceId: string; token: string };
};

async function pairDevices(): Promise<{ t: ReturnType<typeof convexTest> } & SyncContext> {
  const t = convexTest(schema, modules);
  const deviceA = { deviceId: 'device-aaaa-0001', token: 'token-a-'.padEnd(32, 'a') };
  const deviceB = { deviceId: 'device-bbbb-0002', token: 'token-b-'.padEnd(32, 'b') };

  const created = await t.mutation(api.workspaces.create, {
    deviceId: deviceA.deviceId,
    deviceName: 'Web',
    tokenHash: await hashToken(deviceA.token),
    platform: 'web',
  });

  await t.mutation(api.workspaces.join, {
    pairCode: created.pairCode,
    deviceId: deviceB.deviceId,
    deviceName: 'Phone',
    tokenHash: await hashToken(deviceB.token),
    platform: 'android',
  });

  return { t, workspaceId: created.workspaceId, deviceA, deviceB };
}

describe('sync across devices', () => {
  it('propagates an event created on one device to another', async () => {
    const { t, workspaceId, deviceA, deviceB } = await pairDevices();
    const startAt = Date.parse('2026-11-08T18:00:00Z');

    const pushed = await t.mutation(api.sync.push, {
      workspaceId,
      deviceId: deviceA.deviceId,
      token: deviceA.token,
      ops: [
        {
          opId: 'op-event-1',
          type: 'event.upsert',
          event: { eventId: 'event-diwali', title: 'Diwali Party', startAt },
        },
      ],
    });
    expect(pushed.results[0].ok).toBe(true);

    const snapshot = await t.query(api.sync.snapshot, {
      workspaceId,
      deviceId: deviceB.deviceId,
      token: deviceB.token,
    });

    const event = snapshot.events.find((item) => item.eventId === 'event-diwali');
    expect(event?.title).toBe('Diwali Party');
    expect(event?.startAt).toBe(startAt);
    expect(event?.deletedAt).toBeUndefined();
  });

  it('is idempotent for a repeated opId', async () => {
    const { t, workspaceId, deviceA, deviceB } = await pairDevices();
    const op = {
      opId: 'op-event-dup',
      type: 'event.upsert' as const,
      event: { eventId: 'event-once', title: 'Only Once', startAt: Date.parse('2026-05-01T09:00:00Z') },
    };

    await t.mutation(api.sync.push, {
      workspaceId,
      deviceId: deviceA.deviceId,
      token: deviceA.token,
      ops: [op],
    });
    await t.mutation(api.sync.push, {
      workspaceId,
      deviceId: deviceA.deviceId,
      token: deviceA.token,
      ops: [op],
    });

    const rows = await t.run(async (ctx) =>
      ctx.db
        .query('events')
        .withIndex('by_workspace_event', (q) => q.eq('workspaceId', workspaceId).eq('eventId', 'event-once'))
        .collect(),
    );
    expect(rows).toHaveLength(1);

    const snapshot = await t.query(api.sync.snapshot, {
      workspaceId,
      deviceId: deviceB.deviceId,
      token: deviceB.token,
    });
    expect(snapshot.events.filter((item) => item.eventId === 'event-once')).toHaveLength(1);
  });

  it('tombstones an event on removal and surfaces it in the pull stream', async () => {
    const { t, workspaceId, deviceA, deviceB } = await pairDevices();

    await t.mutation(api.sync.push, {
      workspaceId,
      deviceId: deviceA.deviceId,
      token: deviceA.token,
      ops: [
        {
          opId: 'op-event-create',
          type: 'event.upsert',
          event: { eventId: 'event-temp', title: 'Temp', startAt: Date.parse('2026-06-01T10:00:00Z') },
        },
      ],
    });

    await t.mutation(api.sync.push, {
      workspaceId,
      deviceId: deviceA.deviceId,
      token: deviceA.token,
      ops: [{ opId: 'op-event-remove', type: 'event.remove', eventId: 'event-temp' }],
    });

    const pulled = await t.query(api.sync.pull, {
      workspaceId,
      deviceId: deviceB.deviceId,
      token: deviceB.token,
      cursor: 0,
    });

    const removed = pulled.events.find((item) => item.eventId === 'event-temp');
    expect(removed?.deletedAt).toBeTypeOf('number');

    const listed = await t.query(api.events.list, {
      workspaceId,
      deviceId: deviceB.deviceId,
      token: deviceB.token,
    });
    expect(listed.find((item) => item.eventId === 'event-temp')).toBeUndefined();
  });

  it('rejects sync calls without valid device credentials', async () => {
    const { t, workspaceId, deviceB } = await pairDevices();
    await expect(
      t.query(api.sync.snapshot, {
        workspaceId,
        deviceId: deviceB.deviceId,
        token: 'wrong-token',
      }),
    ).rejects.toThrow();
  });
});
