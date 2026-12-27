import { z } from 'zod';

import { toLocalDay } from '@/shared/dates/localDay';
import { convert } from '@/shared/quantity/quantity';

import { oldestLogDay } from './dailyLog';
import { weightSchema } from './quantity';

/** They catch typing mistakes, not unusual workouts. */
export const setLimits = {
  weight: { value: 1000, unit: 'kg' },
  reps: 1000,
  seconds: 24 * 60 * 60,
} as const;

export const workoutTextLimits = { name: 60, note: 500, comment: 500 } as const;

export const setWeightSchema = weightSchema.refine(
  (weight) => convert(weight, 'kg').value <= setLimits.weight.value,
);
export const repsSchema = z.int().min(1).max(setLimits.reps);
export const secondsSchema = z.int().min(1).max(setLimits.seconds);

/** What was done in one set: reps or a time, with a weight or without it. */
const setExtras = {
  weight: setWeightSchema.optional(),
  /** Its place in a superset, where an exercise can be left out of a set. */
  round: z.int().min(1).optional(),
};
const setSchema = z.union([
  z.object({ reps: repsSchema, ...setExtras }),
  z.object({ seconds: secondsSchema, ...setExtras }),
]);

const text = (limit: number) => z.string().trim().min(1).max(limit).optional();

const workoutExerciseSchema = z.object({
  exerciseId: z.string().min(1),
  /** Only a label: the weight is for one side. It never changes the number. */
  perSide: z.boolean(),
  comment: text(workoutTextLimits.comment),
  /** The exercise of the plan it was done instead of. */
  replacesExerciseId: z.string().min(1).optional(),
  /** Shared by the exercises done together. Only in a free workout: a plan has its own. */
  supersetId: z.string().min(1).optional(),
  sets: z.array(setSchema),
});

export const workoutSchema = z
  .object({
    _id: z.uuid(),
    date: z.iso.date().refine((day) => day >= oldestLogDay && day <= toLocalDay(new Date())),
    status: z.enum(['inProgress', 'finished']),
    /** Left out, like `finishedAt`, when it was logged on a later day. */
    startedAt: z.iso.datetime().optional(),
    /** When its last set was saved. Only while it is in progress. */
    lastSetAt: z.iso.datetime().optional(),
    finishedAt: z.iso.datetime().optional(),
    /** Both are null in a free workout. */
    planId: z.string().nullable(),
    sessionId: z.string().nullable(),
    /** The planned exercises that will not be done today. Only while it is in progress. */
    skipped: z.array(z.string().min(1)).optional(),
    name: text(workoutTextLimits.name),
    note: text(workoutTextLimits.note),
    exercises: z.array(workoutExerciseSchema),
  })
  .refine(({ planId, sessionId }) => (planId === null) === (sessionId === null))
  .refine(
    ({ exercises }) => new Set(exercises.map((each) => each.exerciseId)).size === exercises.length,
  )
  .refine(
    ({ status, exercises }) =>
      status === 'inProgress' ||
      (exercises.length > 0 && exercises.every(({ sets }) => sets.length > 0)),
  );

export type WorkoutSet = z.infer<typeof setSchema>;
export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>;
export type Workout = z.infer<typeof workoutSchema>;
