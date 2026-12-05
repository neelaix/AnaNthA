import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { authArgs, requireDevice } from './lib/auth';
import { nextSeq } from './lib/taskOps';
import { recurrence } from './schema';

const eventFields = {
  eventId: v.optional(v.string()),
  title: v.string(),
  description: v.optional(v.string()),
  startAt: v.number(),
  endAt: v.optional(v.number()),
  allDay: v.optional(v.boolean()),
  location: v.optional(v.string()),
  color: v.optional(v.string()),
  timezone: v.optional(v.string()),
  recurrence: v.optional(recurrence),
  clientUpdatedAt: v.optional(v.number()),
};

export type EventInput = {
  eventId?: string;
  title: string;
  description?: string;
  startAt: number;
  endAt?: number;
  allDay?: boolean;
  location?: string;
  color?: string;
  timezone?: string;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    daysOfWeek?: number[];
    endAt?: number;
    count?: number;
  };
  clientUpdatedAt?: number;
};

export function toPublicEvent(doc: any) {
  return {
    eventId: doc.eventId,
    title: doc.title,
    description: doc.description,
    startAt: doc.startAt,
    endAt: doc.endAt,
    allDay: doc.allDay,
    location: doc.location,
    color: doc.color,
    timezone: doc.timezone,
    recurrence: doc.recurrence,
    seq: doc.seq,
    version: doc.version,
    deletedAt: doc.deletedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function clampClientTime(now: number, clientUpdatedAt?: number): number {
  if (!clientUpdatedAt || !Number.isFinite(clientUpdatedAt)) return now;
  if (clientUpdatedAt > now + 120_000) return now;
  if (clientUpdatedAt < now - 30 * 24 * 60 * 60 * 1000) return now;
  return Math.max(clientUpdatedAt, now - 120_000);
}

export async function upsertEvent(
  ctx: any,
  device: { workspaceId: string; deviceId: string },
  input: EventInput,
  now = Date.now(),
): Promise<{ event: ReturnType<typeof toPublicEvent>; conflict: boolean }> {
  const title = (input.title ?? '').trim().slice(0, 200);
  if (!title) throw new Error('Event title is required');
  if (!Number.isFinite(input.startAt)) throw new Error('Event start time is required');

  const eventId = (input.eventId ?? crypto.randomUUID()).slice(0, 80);
  const existing = await ctx.db
    .query('events')
    .withIndex('by_workspace_event', (q: any) =>
      q.eq('workspaceId', device.workspaceId).eq('eventId', eventId),
    )
    .unique();

  if (existing && existing.version > 0 && input.clientUpdatedAt) {
    const stale = clampClientTime(now, input.clientUpdatedAt) < existing.updatedAt - 2000;
    if (stale) {
      return { event: toPublicEvent(existing), conflict: true };
    }
  }

  const seq = await nextSeq(ctx, device.workspaceId);
  const updatedAt = Math.max(now, clampClientTime(now, input.clientUpdatedAt));
  const base = {
    workspaceId: device.workspaceId,
    eventId,
    title,
    description: input.description?.slice(0, 5000),
    startAt: input.startAt,
    endAt: input.endAt,
    allDay: input.allDay ?? existing?.allDay ?? false,
    location: input.location?.slice(0, 300),
    color: input.color?.slice(0, 20),
    timezone: input.timezone ?? existing?.timezone ?? 'UTC',
    recurrence: input.recurrence ?? existing?.recurrence,
    seq,
    version: (existing?.version ?? 0) + 1,
    deletedAt: undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt,
    createdByDeviceId: existing?.createdByDeviceId ?? device.deviceId,
    updatedByDeviceId: device.deviceId,
  };

  let doc: any;
  if (existing) {
    await ctx.db.patch(existing._id, base);
    doc = { ...existing, ...base };
  } else {
    const id = await ctx.db.insert('events', base);
    doc = { ...base, _id: id };
  }
  return { event: toPublicEvent(doc), conflict: false };
}

export async function removeEvent(
  ctx: any,
  device: { workspaceId: string; deviceId: string },
  eventId: string,
  now = Date.now(),
): Promise<void> {
  const existing = await ctx.db
    .query('events')
    .withIndex('by_workspace_event', (q: any) =>
      q.eq('workspaceId', device.workspaceId).eq('eventId', eventId),
    )
    .unique();
  if (!existing || existing.deletedAt) return;
  const seq = await nextSeq(ctx, device.workspaceId);
  await ctx.db.patch(existing._id, {
    deletedAt: now,
    seq,
    version: existing.version + 1,
    updatedAt: now,
    updatedByDeviceId: device.deviceId,
  });
}

export const upsert = mutation({
  args: { ...authArgs, event: v.object(eventFields) },
  handler: async (ctx, args) => {
    const device = await requireDevice(ctx, args);
    return await upsertEvent(ctx, device, args.event as EventInput);
  },
});

export const remove = mutation({
  args: { ...authArgs, eventId: v.string() },
  handler: async (ctx, args) => {
    const device = await requireDevice(ctx, args);
    await removeEvent(ctx, device, args.eventId);
    return { ok: true };
  },
});

export const bulkUpsert = mutation({
  args: { ...authArgs, events: v.array(v.object(eventFields)) },
  handler: async (ctx, args) => {
    const device = await requireDevice(ctx, args);
    let inserted = 0;
    let updated = 0;
    const errors: string[] = [];
    for (const event of args.events.slice(0, 100)) {
      try {
        const existing = event.eventId
          ? await ctx.db
              .query('events')
              .withIndex('by_workspace_event', (q: any) =>
                q.eq('workspaceId', device.workspaceId).eq('eventId', event.eventId!),
              )
              .unique()
          : null;
        await upsertEvent(ctx, device, event as EventInput);
        if (existing) updated += 1;
        else inserted += 1;
      } catch (error) {
        errors.push(error instanceof Error ? error.message : 'Event import failed');
      }
    }
    return { inserted, updated, errors };
  },
});

export const list = query({
  args: { ...authArgs, limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const device = await requireDevice(ctx, args);
    const limit = Math.max(1, Math.min(1000, args.limit ?? 500));
    const events = await ctx.db
      .query('events')
      .withIndex('by_workspace_seq', (q: any) => q.eq('workspaceId', device.workspaceId))
      .order('desc')
      .take(limit);
    return events.filter((item: any) => !item.deletedAt).map(toPublicEvent);
  },
});
