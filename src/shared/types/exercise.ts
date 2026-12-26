import { z } from 'zod';

import { languageCodes } from '@/shared/i18n/languages';

export const muscleGroups = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'abs',
  'cardio',
] as const;

export type MuscleGroup = (typeof muscleGroups)[number];

export const exerciseLimits = { name: 60, description: 500, link: 500 } as const;

/** Only web addresses, so opening one never does anything else on the phone. */
export const linkSchema = z
  .string()
  .max(exerciseLimits.link)
  .regex(/^https?:\/\/[^\s/.]+(\.[^\s/.]+)+([/?#]\S*)?$/i);

/** An exercise the user created. The others are in the catalog. */
export const exerciseSchema = z.object({
  _id: z.uuid(),
  name: z.string().trim().min(1).max(exerciseLimits.name),
  description: z.string().trim().min(1).max(exerciseLimits.description).optional(),
  muscleGroup: z.enum(muscleGroups).optional(),
  link: linkSchema.optional(),
});

export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseValues = Omit<Exercise, '_id'>;

const inEachLanguage = (limit: number) =>
  z.record(z.enum(languageCodes), z.string().trim().min(1).max(limit));

/**
 * The exercises that do not belong to the user, in every language. A higher version adds
 * exercises or corrects them. The ids are fixed, because workouts and plans point to them.
 */
export const catalogSchema = z.object({
  version: z.int().positive(),
  exercises: z.array(
    z.object({
      _id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      name: inEachLanguage(exerciseLimits.name),
      description: inEachLanguage(exerciseLimits.description),
      muscleGroup: z.enum(muscleGroups),
      /** Done for a time instead of reps. Cardio always is, so there it is left out. */
      timed: z.boolean().optional(),
      link: linkSchema.optional(),
    }),
  ),
});

export type Catalog = z.infer<typeof catalogSchema>;
