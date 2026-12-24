import { z } from 'zod';

/** The units of each kind of quantity. The first one is the default. */
export const units = {
  weight: ['kg', 'lb'],
  length: ['cm', 'in'],
} as const;

const value = z.number().positive();

export const weightSchema = z.object({ value, unit: z.enum(units.weight) });
export const lengthSchema = z.object({ value, unit: z.enum(units.length) });

export type Weight = z.infer<typeof weightSchema>;
export type Length = z.infer<typeof lengthSchema>;
export type Quantity = Weight | Length;
export type Unit = Quantity['unit'];
