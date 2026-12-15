import { z } from 'zod';
import { ResourceKind } from './resource';

export const AvailabilityStatus = z.enum(['active', 'archived']);

export const AvailabilityDayType = z.enum(['all', 'weekdays', 'date']);

export const AvailabilityBlockDayType = z.enum(['all', 'weekdays', 'date', 'absolute']);

export const AvailabilityBlockKind = z.enum(['break', 'block']);

const timeHm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const AvailabilityRule = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  resourceId: z.string().uuid(),
  secondaryResourceId: z.string().uuid().nullable(),
  dayType: AvailabilityDayType,
  weekdays: z.number().int().min(1).max(127).nullable().optional(),
  onDate: z.string().nullable().optional(),
  timeFrom: timeHm,
  timeTo: timeHm,
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  status: AvailabilityStatus,
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});

export type AvailabilityRule = z.infer<typeof AvailabilityRule>;
export type AvailabilityDayType = z.infer<typeof AvailabilityDayType>;

export const AvailabilityRuleCreate = z.object({
  resourceId: z.string().uuid(),
  secondaryResourceId: z.string().uuid().nullable().optional(),
  dayType: AvailabilityDayType,
  weekdays: z.number().int().min(1).max(127).optional(),
  onDate: z.string().optional(),
  timeFrom: timeHm,
  timeTo: timeHm,
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
});

export type AvailabilityRuleCreate = z.infer<typeof AvailabilityRuleCreate>;

export const AvailabilityRuleUpdate = z.object({
  resourceId: z.string().uuid().optional(),
  secondaryResourceId: z.string().uuid().nullable().optional(),
  dayType: AvailabilityDayType.optional(),
  weekdays: z.number().int().min(1).max(127).nullable().optional(),
  onDate: z.string().nullable().optional(),
  timeFrom: timeHm.optional(),
  timeTo: timeHm.optional(),
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  status: AvailabilityStatus.optional(),
});

export type AvailabilityRuleUpdate = z.infer<typeof AvailabilityRuleUpdate>;

export const AvailabilityRuleList = z.object({
  items: z.array(AvailabilityRule),
  nextCursor: z.string().nullable().optional(),
});

export type AvailabilityRuleList = z.infer<typeof AvailabilityRuleList>;

export const AvailabilityBlock = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  resourceId: z.string().uuid(),
  kind: AvailabilityBlockKind,
  dayType: AvailabilityBlockDayType,
  weekdays: z.number().int().min(1).max(127).nullable().optional(),
  onDate: z.string().nullable().optional(),
  timeFrom: z.string().nullable().optional(),
  timeTo: z.string().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  status: AvailabilityStatus,
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
});

export type AvailabilityBlock = z.infer<typeof AvailabilityBlock>;
export type AvailabilityBlockKind = z.infer<typeof AvailabilityBlockKind>;
export type AvailabilityBlockDayType = z.infer<typeof AvailabilityBlockDayType>;

export const AvailabilityBlockCreate = z.object({
  resourceId: z.string().uuid(),
  kind: AvailabilityBlockKind,
  dayType: AvailabilityBlockDayType,
  weekdays: z.number().int().min(1).max(127).optional(),
  onDate: z.string().optional(),
  timeFrom: z.string().optional(),
  timeTo: z.string().optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  title: z.string().optional(),
});

export type AvailabilityBlockCreate = z.infer<typeof AvailabilityBlockCreate>;

export const AvailabilityBlockUpdate = z.object({
  resourceId: z.string().uuid().optional(),
  kind: AvailabilityBlockKind.optional(),
  dayType: AvailabilityBlockDayType.optional(),
  weekdays: z.number().int().min(1).max(127).nullable().optional(),
  onDate: z.string().nullable().optional(),
  timeFrom: z.string().nullable().optional(),
  timeTo: z.string().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  validFrom: z.string().nullable().optional(),
  validTo: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  status: AvailabilityStatus.optional(),
});

export type AvailabilityBlockUpdate = z.infer<typeof AvailabilityBlockUpdate>;

export const AvailabilityBlockList = z.object({
  items: z.array(AvailabilityBlock),
  nextCursor: z.string().nullable().optional(),
});

export type AvailabilityBlockList = z.infer<typeof AvailabilityBlockList>;

export const FreeInterval = z.object({
  date: z.string(),
  timeFrom: z.string(),
  timeTo: z.string(),
  slots: z.array(z.string()).optional(),
  secondaryResourceId: z.string().uuid().nullable().optional(),
  ruleIds: z.array(z.string().uuid()).optional(),
});

export type FreeInterval = z.infer<typeof FreeInterval>;

export const FreeTimeResourceItem = z.object({
  resourceId: z.string().uuid(),
  resourceName: z.string(),
  resourceKind: ResourceKind,
  intervals: z.array(FreeInterval),
});

export type FreeTimeResourceItem = z.infer<typeof FreeTimeResourceItem>;

export const FreeTimeResponse = z.object({
  timezone: z.string(),
  dateFrom: z.string(),
  dateTo: z.string(),
  slotMinutes: z.number().int().nullable().optional(),
  items: z.array(FreeTimeResourceItem),
});

export type FreeTimeResponse = z.infer<typeof FreeTimeResponse>;
