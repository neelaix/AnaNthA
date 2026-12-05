import { v } from 'convex/values';
import { query } from './_generated/server';
import { FESTIVALS, type FestivalDefinition } from './festivalsData';

const pad = (value: number) => String(value).padStart(2, '0');

export interface FestivalOccurrence {
  id: string;
  name: string;
  type: FestivalDefinition['type'];
  religion?: FestivalDefinition['religion'];
  holidayType: FestivalDefinition['holidayType'];
  regions?: string[];
  date: string;
  annuallyRecurring: boolean;
}

function resolveForYear(definition: FestivalDefinition, year: number): string | null {
  if (definition.dates && definition.dates[year]) return definition.dates[year];
  if (definition.monthDay) {
    const [month, day] = definition.monthDay;
    return `${year}-${pad(month)}-${pad(day)}`;
  }
  return null;
}

function matchesRegion(definition: FestivalDefinition, region?: string): boolean {
  if (!definition.regions || definition.regions.length === 0) return true;
  if (!region) return true;
  return definition.regions.includes(region);
}

export const list = query({
  args: {
    year: v.optional(v.number()),
    region: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const now = new Date();
    const year = Math.max(2000, Math.min(2100, Math.floor(args.year ?? now.getFullYear())));
    const region = args.region?.trim().toUpperCase() || undefined;

    const occurrences: FestivalOccurrence[] = [];
    for (const definition of FESTIVALS) {
      if (!matchesRegion(definition, region)) continue;
      const date = resolveForYear(definition, year);
      if (!date) continue;
      occurrences.push({
        id: definition.id,
        name: definition.name,
        type: definition.type,
        religion: definition.religion,
        holidayType: definition.holidayType,
        regions: definition.regions,
        date,
        annuallyRecurring: Boolean(definition.monthDay) && !definition.dates,
      });
    }

    occurrences.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    return { year, region: region ?? null, festivals: occurrences };
  },
});

export const years = query({
  args: {},
  handler: async () => {
    const years = new Set<number>();
    for (const festival of FESTIVALS) {
      for (const year of Object.keys(festival.dates ?? {})) years.add(Number(year));
    }
    return Array.from(years).sort((a, b) => a - b);
  },
});
