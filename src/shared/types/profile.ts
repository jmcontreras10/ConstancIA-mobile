import { z } from 'zod';

import { toLocalDay } from '@/shared/dates/localDay';
import { languageCodes } from '@/shared/i18n/languages';
import { convert } from '@/shared/quantity/quantity';

import { measurementTypes } from './measurement';
import { lengthSchema, units } from './quantity';

export const oldestDateOfBirth = '1900-01-01';

export const heightLimits = {
  min: { value: 50, unit: 'cm' },
  max: { value: 250, unit: 'cm' },
} as const;

export const nameSchema = z.string().trim().min(1);

export const dateOfBirthSchema = z.iso
  .date()
  .refine((day) => day >= oldestDateOfBirth && day <= toLocalDay(new Date()));

export const heightSchema = lengthSchema.refine((height) => {
  const { value } = convert(height, 'cm');
  return value >= heightLimits.min.value && value <= heightLimits.max.value;
});

export const profileSchema = z.object({
  _id: z.uuid(),
  name: nameSchema,
  dateOfBirth: dateOfBirthSchema,
  height: heightSchema,
  language: z.enum(languageCodes),
  preferredUnits: z.object({
    weight: z.enum(units.weight),
    length: z.enum(units.length),
  }),
  /** The body measurements to track. Left out until the user chooses them. */
  measurements: z.array(z.enum(measurementTypes)).optional(),
  /** Left out when it is empty. */
  description: z.string().trim().min(1).optional(),
});

export type Profile = z.infer<typeof profileSchema>;
