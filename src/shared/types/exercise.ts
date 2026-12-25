import { z } from 'zod';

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

/** An exercise the user created. The starter ones come with the app and are not saved. */
export const exerciseSchema = z.object({
  _id: z.uuid(),
  name: z.string().trim().min(1).max(exerciseLimits.name),
  description: z.string().trim().min(1).max(exerciseLimits.description).optional(),
  muscleGroup: z.enum(muscleGroups).optional(),
  link: linkSchema.optional(),
});

export type Exercise = z.infer<typeof exerciseSchema>;
export type ExerciseValues = Omit<Exercise, '_id'>;
