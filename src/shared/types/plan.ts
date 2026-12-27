import { z } from 'zod';

import { convert } from '@/shared/quantity/quantity';

import {
  bodyWeightSchema,
  kcalSchema,
  oldestLogDay,
  proteinSchema,
  sleepMinutesSchema,
} from './dailyLog';
import { repsSchema, secondsSchema } from './workout';

export const planLimits = { name: 60, sets: 50 } as const;

/** The days a plan can start or end. */
export const planDays = { min: oldestLogDay, max: '2100-12-31' } as const;

const name = z.string().trim().min(1).max(planLimits.name);
const day = z.iso.date().refine((date) => date >= planDays.min && date <= planDays.max);
const sets = z.int().min(1).max(planLimits.sets);
const exercise = {
  exerciseId: z.string().min(1),
  /** Shared by the exercises that are done together, as a superset. */
  supersetId: z.string().min(1).optional(),
};

/** A number of reps, or a range such as 8 to 12. */
const planRepsSchema = z.union([
  repsSchema,
  z.object({ min: repsSchema, max: repsSchema }).refine(({ min, max }) => min < max),
]);

export const planExerciseSchema = z.discriminatedUnion('method', [
  z.object({ ...exercise, method: z.literal('classic'), sets, reps: planRepsSchema }),
  z.object({
    ...exercise,
    method: z.literal('custom'),
    sets: z
      .array(
        z.object({
          reps: planRepsSchema,
          /** Done right after the previous set, with no rest and less weight. */
          drop: z.literal(true).optional(),
        }),
      )
      .min(1)
      .max(planLimits.sets)
      .refine(([first]) => !first?.drop),
  }),
  z.object({ ...exercise, method: z.literal('time'), sets, seconds: secondsSchema }),
]);

const noneRepeated = (all: { exerciseId: string }[]) =>
  new Set(all.map((each) => each.exerciseId)).size === all.length;

const exercises = z.array(planExerciseSchema);

/** Without a maximum, the goal is to get at least to the minimum. */
const range = (value: z.ZodNumber) =>
  z
    .object({ min: value, max: value.optional() })
    .refine(({ min, max }) => max === undefined || min < max);

/** Calories can have only a maximum too, but never neither of the two. */
const kcalRange = z
  .object({ min: kcalSchema.optional(), max: kcalSchema.optional() })
  .refine(({ min, max }) =>
    min === undefined ? max !== undefined : max === undefined || min < max,
  );

/** All of them are optional. What is left out has no goal. */
const goalsSchema = z.object({
  weight: z
    .object({ start: bodyWeightSchema, target: bodyWeightSchema })
    .refine(({ start, target }) => convert(start, target.unit).value !== target.value)
    .optional(),
  sleepMinutes: range(sleepMinutesSchema).optional(),
  kcal: kcalRange.optional(),
  proteinG: range(proteinSchema).optional(),
});

/** While it is created, anything can be missing. */
const draftSchema = z.object({
  _id: z.uuid(),
  status: z.literal('draft'),
  name: name.optional(),
  /** Left out until one is chosen. It means the day the plan is started. */
  startDate: day.optional(),
  estimatedEndDate: day.optional(),
  goals: goalsSchema.optional(),
  sessions: z.array(
    z.object({ _id: z.uuid(), name: name.optional(), exercises: exercises.refine(noneRepeated) }),
  ),
});

const lockedSchema = z
  .object({
    _id: z.uuid(),
    status: z.enum(['scheduled', 'active', 'finished', 'canceled']),
    name,
    startDate: day,
    estimatedEndDate: day,
    /** The day it really ended. Null until it is closed. */
    endDate: day.nullable(),
    goals: goalsSchema.optional(),
    sessions: z
      .array(z.object({ _id: z.uuid(), name, exercises: exercises.min(1).refine(noneRepeated) }))
      .min(1),
  })
  .refine(({ startDate, estimatedEndDate }) => estimatedEndDate >= startDate)
  .refine(
    ({ status, endDate }) => (endDate === null) === (status === 'scheduled' || status === 'active'),
  );

export const planSchema = z.union([draftSchema, lockedSchema]);

export type PlanReps = z.infer<typeof planRepsSchema>;
export type PlanExercise = z.infer<typeof planExerciseSchema>;
export type PlanGoals = z.infer<typeof goalsSchema>;
export type PlanDraft = z.infer<typeof draftSchema>;
export type PlanSession = PlanDraft['sessions'][number];
export type LockedPlan = z.infer<typeof lockedSchema>;
export type Plan = z.infer<typeof planSchema>;
export type PlanStatus = Plan['status'];
