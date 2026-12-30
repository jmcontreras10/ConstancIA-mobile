import { z } from 'zod';

import { toLocalDay } from '@/shared/dates/localDay';
import { convert } from '@/shared/quantity/quantity';

import { oldestLogDay } from './dailyLog';
import { lengthSchema } from './quantity';

/** Everything that can be measured, from top to bottom of the body. */
export const measurementTypes = [
  'neck',
  'shoulders',
  'chest',
  'biceps',
  'forearm',
  'waist',
  'hips',
  'thigh',
  'calf',
] as const;
export const sides = ['right', 'left'] as const;

export type MeasurementType = (typeof measurementTypes)[number];
export type Side = (typeof sides)[number];

const sided: readonly MeasurementType[] = ['biceps', 'forearm', 'thigh', 'calf'];
export const hasSides = (type: MeasurementType) => sided.includes(type);

/** They catch typing mistakes, not unusual bodies. */
export const measurementLimits = {
  min: { value: 10, unit: 'cm' },
  max: { value: 250, unit: 'cm' },
} as const;

export const measurementSizeSchema = lengthSchema.refine((size) => {
  const { value } = convert(size, 'cm');
  return value >= measurementLimits.min.value && value <= measurementLimits.max.value;
});

const measurementSchema = z
  .object({
    type: z.enum(measurementTypes),
    side: z.enum(sides).optional(),
    size: measurementSizeSchema,
  })
  .refine(({ type, side }) => hasSides(type) === (side !== undefined));

/** What was measured on one day. */
export const measurementDaySchema = z.object({
  _id: z.uuid(),
  date: z.iso.date().refine((day) => day >= oldestLogDay && day <= toLocalDay(new Date())),
  values: z
    .array(measurementSchema)
    .min(1)
    .refine(
      (values) => new Set(values.map(({ type, side }) => `${type} ${side}`)).size === values.length,
    ),
});

export type Measurement = z.infer<typeof measurementSchema>;
export type MeasurementDay = z.infer<typeof measurementDaySchema>;
