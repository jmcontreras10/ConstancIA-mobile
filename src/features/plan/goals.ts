import { readHours } from '@/shared/dates/hours';
import { addDays, type LocalDay } from '@/shared/dates/localDay';
import type { Language } from '@/shared/i18n/languages';
import { average } from '@/shared/quantity/average';
import { convert, formatNumber, parseNumber, parseWhole } from '@/shared/quantity/quantity';
import {
  bodyWeightSchema,
  type DailyLog,
  kcalSchema,
  proteinSchema,
  sleepMinutesSchema,
} from '@/shared/types/dailyLog';
import type { LockedPlan, PlanDraft, PlanGoals } from '@/shared/types/plan';
import type { Weight } from '@/shared/types/quantity';

/** In the order they are listed. */
export const goalKinds = ['weight', 'sleepMinutes', 'kcal', 'proteinG'] as const;

export type GoalKind = (typeof goalKinds)[number];

/** One end of a goal, as it is written. Only sleep uses the minutes, and only weight the unit. */
export type SideDraft = { text: string; minutes: string; unit: Weight['unit'] };

/** The start and the target of the weight, or the two ends of a range. */
export type GoalDraft = { from: SideDraft; to: SideDraft };

/** The boxes of a goal. A new weight goal starts from the latest weight. */
export function toGoalDraft(
  kind: GoalKind,
  goals: PlanGoals | undefined,
  last: Weight | null,
  unit: Weight['unit'],
  language: Language,
): GoalDraft {
  const empty: SideDraft = { text: '', minutes: '', unit: last?.unit ?? unit };
  if (kind === 'weight') {
    const side = (weight: Weight | null | undefined): SideDraft =>
      weight
        ? { text: formatNumber(weight.value, language), minutes: '', unit: weight.unit }
        : empty;
    return { from: side(goals?.weight?.start ?? last), to: side(goals?.weight?.target) };
  }
  const range = goals?.[kind];
  if (!range) return { from: empty, to: empty };
  const side = (value: number | undefined): SideDraft => {
    if (value === undefined) return empty;
    return kind === 'sleepMinutes'
      ? { ...empty, text: String(Math.floor(value / 60)), minutes: String(value % 60) }
      : { ...empty, text: String(value) };
  };
  return { from: side(range.min), to: side(range.max) };
}

/** Only calories can have a maximum without a minimum. */
export const needsMin = (kind: GoalKind) => kind !== 'kcal';

const wholeSchemas = { kcal: kcalSchema, proteinG: proteinSchema };

export type GoalErrors = {
  from?: boolean;
  to?: boolean;
  /** The two ends are fine on their own, but not together. */
  together?: boolean;
  /** Neither end of the range was written. */
  empty?: boolean;
};

/** The goal to save, or what is wrong with it. */
export function checkGoal(
  kind: GoalKind,
  { from, to }: GoalDraft,
): { goal: PlanGoals; errors?: undefined } | { goal: null; errors: GoalErrors } {
  if (kind === 'weight') {
    const read = ({ text, unit }: SideDraft) =>
      bodyWeightSchema.safeParse({ value: parseNumber(text), unit });
    const start = read(from);
    const target = read(to);
    if (!start.success || !target.success)
      return { goal: null, errors: { from: !start.success, to: !target.success } };
    if (convert(start.data, target.data.unit).value === target.data.value)
      return { goal: null, errors: { together: true } };
    return { goal: { weight: { start: start.data, target: target.data } } };
  }

  const read = ({ text, minutes }: SideDraft) =>
    kind === 'sleepMinutes'
      ? sleepMinutesSchema.safeParse(readHours(text, minutes))
      : wholeSchemas[kind].safeParse(parseWhole(text));
  const isEmpty = ({ text, minutes }: SideDraft) => text.trim() === '' && minutes.trim() === '';
  const min = isEmpty(from) && !needsMin(kind) ? undefined : read(from);
  const max = isEmpty(to) ? undefined : read(to);
  if (!min && !max) return { goal: null, errors: { empty: true } };
  if (min?.success === false || max?.success === false)
    return { goal: null, errors: { from: min?.success === false, to: max?.success === false } };
  if (min && max && min.data >= max.data) return { goal: null, errors: { together: true } };
  return { goal: { [kind]: { ...(min && { min: min.data }), ...(max && { max: max.data }) } } };
}

/** Sets a goal of a draft, or removes it when it is undefined. */
export const putGoal = (plan: PlanDraft, goal: PlanGoals): PlanDraft => ({
  ...plan,
  goals: { ...plan.goals, ...goal },
});

/** The weight goal looks at this many days, up to the last one. */
const weightDays = 7;

/** The days whose entries count for the goals. A closed plan ends on its closing date. */
export function goalDays(plan: LockedPlan, today: LocalDay): { from: LocalDay; to: LocalDay } {
  const to = plan.endDate ?? today;
  const week = addDays(to, 1 - weightDays);
  return { from: plan.startDate < week ? plan.startDate : week, to };
}

/** How much is left to the target, in the unit of `current`. 0 once it is reached or passed. */
function weightLeft(goal: NonNullable<PlanGoals['weight']>, current: Weight): number {
  const start = convert(goal.start, current.unit).value;
  const target = convert(goal.target, current.unit).value;
  const left = target > start ? target - current.value : current.value - target;
  // As it is shown, with one decimal, so it never says that 0 is left.
  return Math.max(0, Math.round(left * 10) / 10);
}

/** `reached` is for a goal without a maximum. */
export type RangeStatus = 'below' | 'within' | 'above' | 'reached';

export type GoalProgress =
  | { kind: 'weight'; average: Weight; left: number }
  | { kind: Exclude<GoalKind, 'weight'>; average: number; status: RangeStatus };

function rangeStatus(value: number, { min, max }: { min?: number; max?: number }): RangeStatus {
  if (min !== undefined && value < min) return 'below';
  if (max === undefined) return 'reached';
  return value > max ? 'above' : 'within';
}

/** How a goal is going. Null when it has no data. The weight is in `unit`. */
export function goalProgress(
  kind: GoalKind,
  plan: LockedPlan,
  logs: DailyLog[],
  today: LocalDay,
  unit: Weight['unit'],
): GoalProgress | null {
  const { to } = goalDays(plan, today);
  const between = (from: LocalDay) => logs.filter(({ date }) => date >= from && date <= to);

  if (kind === 'weight') {
    const weights = between(addDays(to, 1 - weightDays)).flatMap(({ weight }) =>
      weight ? [convert(weight, unit).value] : [],
    );
    const value = average(weights);
    if (value === null || !plan.goals?.weight) return null;
    const current: Weight = { value, unit };
    return { kind, average: current, left: weightLeft(plan.goals.weight, current) };
  }

  const range = plan.goals?.[kind];
  const read = (log: DailyLog) =>
    kind === 'sleepMinutes' ? log.sleepMinutes : log.nutrition?.[kind];
  const exact = average(
    between(plan.startDate)
      .map(read)
      .filter((value) => value !== undefined),
  );
  if (exact === null || !range) return null;
  // Compared as it is shown, so the number and the words always agree.
  const value = Math.round(exact);
  return { kind, average: value, status: rangeStatus(value, range) };
}

/** A new draft like the given plan, without its dates. */
export function copyPlan(plan: LockedPlan, last: Weight | null, newId: () => string): PlanDraft {
  const { weight, ...others } = plan.goals ?? {};
  // The goal starts again from the latest weight, unless it was already reached.
  const start = last ?? weight?.start;
  const next = weight && start && weightLeft(weight, start) > 0 ? { ...weight, start } : undefined;
  return {
    _id: newId(),
    status: 'draft',
    name: plan.name,
    goals: { ...others, ...(next && { weight: next }) },
    sessions: plan.sessions.map((session) => ({ ...session, _id: newId() })),
  };
}
