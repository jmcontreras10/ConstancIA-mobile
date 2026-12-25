import { z } from 'zod';

import { toLocalDay } from '@/shared/dates/localDay';
import { convert } from '@/shared/quantity/quantity';

import { weightSchema } from './quantity';

/** The first day that can be logged. */
export const oldestLogDay = '1900-01-01';

export const bodyWeightLimits = {
  min: { value: 20, unit: 'kg' },
  max: { value: 400, unit: 'kg' },
} as const;

/** Whole numbers only. They catch typing mistakes, not unusual days. */
export const logLimits = {
  sleepMinutes: { min: 1, max: 24 * 60 },
  kcal: { min: 0, max: 20000 },
  proteinG: { min: 0, max: 1000 },
  steps: { min: 0, max: 200000 },
} as const;

const whole = ({ min, max }: { min: number; max: number }) => z.number().int().min(min).max(max);

export const bodyWeightSchema = weightSchema.refine((weight) => {
  const { value } = convert(weight, 'kg');
  return value >= bodyWeightLimits.min.value && value <= bodyWeightLimits.max.value;
});

export const sleepMinutesSchema = whole(logLimits.sleepMinutes);
export const kcalSchema = whole(logLimits.kcal);
export const proteinSchema = whole(logLimits.proteinG);
export const stepsSchema = whole(logLimits.steps);

/** What was logged on one day. Anything not logged is left out. */
export const dailyLogSchema = z.object({
  _id: z.uuid(),
  date: z.iso.date().refine((day) => day >= oldestLogDay && day <= toLocalDay(new Date())),
  weight: bodyWeightSchema.optional(),
  sleepMinutes: sleepMinutesSchema.optional(),
  /** Either value can be logged without the other. */
  nutrition: z
    .object({ kcal: kcalSchema.optional(), proteinG: proteinSchema.optional() })
    .refine(({ kcal, proteinG }) => kcal !== undefined || proteinG !== undefined)
    .optional(),
  steps: stepsSchema.optional(),
});

export type DailyLog = z.infer<typeof dailyLogSchema>;
