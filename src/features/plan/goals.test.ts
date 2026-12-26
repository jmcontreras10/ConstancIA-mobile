import type { DailyLog } from '@/shared/types/dailyLog';
import type { LockedPlan, PlanGoals } from '@/shared/types/plan';

import { checkGoal, copyPlan, type GoalKind, goalProgress, toGoalDraft } from './goals';

const today = '2027-01-20';
const kg = (value: number) => ({ value, unit: 'kg' as const });
const day = (date: string, values: Partial<DailyLog>): DailyLog => ({ _id: date, date, ...values });

const plan = (goals: PlanGoals, changes: Partial<LockedPlan> = {}): LockedPlan => ({
  _id: 'p1',
  status: 'active',
  name: 'Strength',
  startDate: '2027-01-04',
  estimatedEndDate: '2027-03-28',
  endDate: null,
  goals,
  sessions: [
    {
      _id: 's1',
      name: 'Push',
      exercises: [{ exerciseId: 'squat', method: 'classic', sets: 4, reps: 10 }],
    },
  ],
  ...changes,
});
const progress = (kind: GoalKind, on: LockedPlan, logs: DailyLog[]) =>
  goalProgress(kind, on, logs, today, 'kg');

test('6 h 40 min is below a goal of 7 to 8 hours', () => {
  const sleep = plan({ sleepMinutes: { min: 420, max: 480 } });
  const nights = (...minutes: number[]) =>
    minutes.map((sleepMinutes, index) => day(`2027-01-1${index}`, { sleepMinutes }));
  expect(progress('sleepMinutes', sleep, nights(380, 420))).toMatchObject({
    average: 400,
    status: 'below',
  });
  expect(progress('sleepMinutes', sleep, nights(420))).toMatchObject({ status: 'within' });
  expect(progress('sleepMinutes', sleep, nights(480))).toMatchObject({ status: 'within' });
  expect(progress('sleepMinutes', sleep, nights(500))).toMatchObject({ status: 'above' });
});

test('without a maximum, the goal is below or reached', () => {
  const sleep = plan({ sleepMinutes: { min: 420 } });
  const night = (sleepMinutes: number) => [day('2027-01-10', { sleepMinutes })];
  expect(progress('sleepMinutes', sleep, night(400))).toMatchObject({ status: 'below' });
  expect(progress('sleepMinutes', sleep, night(420))).toMatchObject({ status: 'reached' });
  expect(progress('sleepMinutes', sleep, night(600))).toMatchObject({ status: 'reached' });
});

test('calories can have only a maximum', () => {
  const kcal = plan({ kcal: { max: 2300 } });
  const eaten = (amount: number) => [day('2027-01-10', { nutrition: { kcal: amount } })];
  expect(progress('kcal', kcal, eaten(1500))).toMatchObject({ status: 'within' });
  expect(progress('kcal', kcal, eaten(2300))).toMatchObject({ status: 'within' });
  expect(progress('kcal', kcal, eaten(2301))).toMatchObject({ status: 'above' });

  const draft = toGoalDraft('kcal', kcal.goals, null, 'kg', 'es');
  expect(checkGoal('kcal', draft).goal).toEqual(kcal.goals);
  const nothing = toGoalDraft('kcal', undefined, null, 'kg', 'es');
  expect(checkGoal('kcal', nothing).errors).toEqual({ empty: true });
});

test('an average uses the days of the plan that have an entry', () => {
  const protein = plan({ proteinG: { min: 140, max: 160 } });
  const logs = [
    day('2027-01-03', { nutrition: { proteinG: 10 } }),
    day('2027-01-04', { nutrition: { proteinG: 150 } }),
    day('2027-01-10', { nutrition: { kcal: 2000 } }),
    day('2027-01-20', { nutrition: { proteinG: 170 } }),
  ];
  expect(progress('proteinG', protein, logs)).toMatchObject({ average: 160, status: 'within' });
  expect(progress('proteinG', protein, logs.slice(0, 1))).toBeNull();

  const closed = plan(protein.goals!, { status: 'finished', endDate: '2027-01-19' });
  expect(progress('proteinG', closed, logs)).toMatchObject({ average: 150 });
});

test('the weight left comes from the last 7 days, whichever way it goes', () => {
  const gain = plan({ weight: { start: kg(74.5), target: kg(77) } });
  const logs = [
    day('2027-01-13', { weight: kg(70) }),
    day('2027-01-14', { weight: kg(75) }),
    day('2027-01-20', { weight: kg(76) }),
  ];
  expect(progress('weight', gain, logs)).toMatchObject({ average: kg(75.5), left: 1.5 });
  expect(progress('weight', gain, logs.slice(0, 1))).toBeNull();
  expect(progress('weight', gain, [day(today, { weight: kg(78) })])).toMatchObject({ left: 0 });

  const lose = plan({ weight: { start: kg(80), target: kg(75) } });
  expect(progress('weight', lose, logs)).toMatchObject({ left: 0.5 });
  expect(goalProgress('weight', gain, logs, today, 'lb')).toMatchObject({ left: 3.3 });
});

test('checks a goal, and opening and saving it changes nothing', () => {
  const goals: PlanGoals = {
    weight: { start: kg(74.5), target: { value: 170, unit: 'lb' } },
    sleepMinutes: { min: 420, max: 465 },
    kcal: { min: 2000, max: 2300 },
    proteinG: { min: 140 },
  };
  for (const kind of ['weight', 'sleepMinutes', 'kcal', 'proteinG'] as const) {
    const draft = toGoalDraft(kind, goals, null, 'kg', 'es');
    expect(checkGoal(kind, draft).goal).toEqual({ [kind]: goals[kind] });
  }

  const side = (text: string) => ({ text, minutes: '', unit: 'kg' as const });
  const errors = (kind: GoalKind, from: string, to: string) =>
    checkGoal(kind, { from: side(from), to: side(to) }).errors;
  expect(errors('kcal', '2300', '2300')).toEqual({ together: true });
  expect(errors('proteinG', '', '160')).toEqual({ from: true, to: false });
  expect(errors('proteinG', '', '')).toEqual({ from: true, to: false });
  expect(errors('sleepMinutes', '7', '')).toBeUndefined();
  expect(errors('weight', '75', '75')).toEqual({ together: true });
  expect(errors('sleepMinutes', '7', '25')).toEqual({ from: false, to: true });
});

test('a new weight goal starts from the latest weight', () => {
  const last = { value: 165, unit: 'lb' as const };
  expect(toGoalDraft('weight', undefined, last, 'kg', 'en')).toMatchObject({
    from: { text: '165', unit: 'lb' },
    to: { text: '', unit: 'lb' },
  });
});

test('a copy has its own ids, no dates, and the latest weight', () => {
  let id = 0;
  const newId = () => `new-${++id}`;
  const goals: PlanGoals = {
    weight: { start: kg(74.5), target: kg(77) },
    kcal: { min: 2000, max: 2300 },
  };
  const copy = copyPlan(plan(goals), kg(76), newId);
  expect(copy).toEqual({
    _id: 'new-1',
    status: 'draft',
    name: 'Strength',
    goals: { weight: { start: kg(76), target: kg(77) }, kcal: goals.kcal },
    sessions: [{ ...plan(goals).sessions[0], _id: 'new-2' }],
  });
  expect(copyPlan(plan(goals), null, newId).goals).toEqual(goals);
  // Reached: from here, the same target would mean losing weight.
  expect(copyPlan(plan(goals), kg(78), newId).goals).toEqual({ kcal: goals.kcal });
});
