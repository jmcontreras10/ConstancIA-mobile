import type { LockedPlan, PlanDraft, PlanExercise } from '@/shared/types/plan';

import {
  addSession,
  backToDraft,
  closeNow,
  finishDay,
  isBlank,
  isOverdue,
  missingIn,
  overlaps,
  putExercise,
  removeExercise,
  replacedOn,
  sortPlans,
  startPlan,
} from './plan';

const today = '2027-01-08';
const bench: PlanExercise = { exerciseId: 'bench-press', method: 'classic', sets: 4, reps: 10 };
const plank: PlanExercise = { exerciseId: 'plank', method: 'time', sets: 3, seconds: 45 };

const draft: PlanDraft = {
  _id: 'p1',
  status: 'draft',
  name: 'Strength',
  estimatedEndDate: '2027-03-28',
  sessions: [
    { _id: 's1', name: 'Push', exercises: [bench] },
    { _id: 's2', exercises: [] },
  ],
};
const locked = (_id: string, status: LockedPlan['status'], endDate: string | null = null) =>
  ({ ...startPlan({ ...draft, _id }, today), status, endDate }) as LockedPlan;

test('starts today by default, without the sessions that were left empty', () => {
  expect(missingIn(draft, today)).toEqual([]);
  expect(startPlan(draft, today)).toMatchObject({
    status: 'active',
    startDate: today,
    endDate: null,
    sessions: [{ _id: 's1' }],
  });
});

test('a future start date schedules it, and until that day it can go back', () => {
  const scheduled = startPlan({ ...draft, startDate: '2027-01-11' }, today);
  expect(scheduled.status).toBe('scheduled');

  const again = backToDraft(scheduled, '2027-01-10');
  expect(again).toMatchObject({ status: 'draft', startDate: '2027-01-11' });
  expect(again).not.toHaveProperty('endDate');
  expect(() => backToDraft(scheduled, '2027-01-11')).toThrow();
  expect(() => backToDraft(startPlan(draft, today), today)).toThrow();
  expect(() => startPlan(scheduled, today)).toThrow();
});

test('says everything that is missing', () => {
  const blank: PlanDraft = { _id: 'p', status: 'draft', sessions: [{ _id: 's', exercises: [] }] };
  expect(isBlank(blank)).toBe(true);
  expect(missingIn(blank, today)).toEqual(['name', 'end', 'sessions']);
  expect(missingIn({ ...draft, estimatedEndDate: '2027-01-07' }, today)).toEqual(['dates']);
  expect(missingIn({ ...draft, estimatedEndDate: today }, today)).toEqual([]);

  const sessions = [
    { _id: 's1', name: 'Push', exercises: [] },
    { _id: 's2', exercises: [bench] },
  ];
  expect(missingIn({ ...draft, sessions }, today)).toEqual(['sessionNames', 'exercises']);
});

test('uses the empty session there is before adding another one', () => {
  expect(addSession(draft, 'new').sessionId).toBe('s2');
  const added = addSession({ ...draft, sessions: [] }, 'new');
  expect(added).toMatchObject({ sessionId: 'new', plan: { sessions: [{ _id: 'new' }] } });
});

test('the same exercise can be in several sessions, but only once in each', () => {
  const inBoth = putExercise(putExercise(draft, 's2', bench), 's1', plank);
  expect(inBoth.sessions.map(({ exercises }) => exercises)).toEqual([[bench, plank], [bench]]);

  const changed = putExercise(inBoth, 's1', { ...bench, sets: 5 });
  expect(changed.sessions[0].exercises).toEqual([{ ...bench, sets: 5 }, plank]);
  expect(changed.sessions[1].exercises).toEqual([bench]);
  expect(removeExercise(changed, 's1', 'bench-press').sessions[0].exercises).toEqual([plank]);
});

test('lists the active plan first, then the next one, then the closed ones by date', () => {
  const plans = [
    locked('old', 'finished', '2026-05-01'),
    draft,
    { _id: 'blank', status: 'draft', sessions: [] } as PlanDraft,
    locked('new', 'canceled', '2026-11-01'),
    locked('now', 'active'),
  ];
  expect(sortPlans(plans).map(({ _id }) => _id)).toEqual(['now', 'p1', 'new', 'old']);
});

test('the active plan makes room for the new one', () => {
  const active = locked('now', 'active');
  expect(overlaps(active, '2027-03-28')).toBe(true);
  expect(overlaps(active, '2027-03-29')).toBe(false);
  // It cannot finish before the day it started.
  expect(finishDay(active, today)).toBeNull();
  expect(finishDay(active, '2027-01-09')).toBe(today);

  expect(closeNow('finished', '2027-02-01', today)).toBeUndefined();
  expect(closeNow('finished', today, today)).toEqual({ status: 'finished', endDate: '2027-01-07' });
  expect(closeNow('canceled', '2027-02-01', today)).toEqual({ status: 'canceled', endDate: today });

  const next = startPlan({ ...draft, startDate: '2027-02-01' }, today);
  expect(replacedOn([active, next])).toBe('2027-01-31');
  expect(replacedOn([active, draft])).toBeUndefined();
});

test('a plan that passed its end asks what to do, unless another one is scheduled', () => {
  const active = locked('now', 'active');
  const next = startPlan(
    { ...draft, startDate: '2027-04-10', estimatedEndDate: '2027-06-01' },
    today,
  );
  expect(isOverdue(active, [active], '2027-03-28')).toBe(false);
  expect(isOverdue(active, [active, draft], '2027-03-29')).toBe(true);
  expect(isOverdue(active, [active, next], '2027-03-29')).toBe(false);
});

test('a draft with only a goal is not blank', () => {
  const blank: PlanDraft = { _id: 'p', status: 'draft', sessions: [] };
  expect(isBlank({ ...blank, goals: { kcal: undefined } })).toBe(true);
  expect(isBlank({ ...blank, goals: { kcal: { min: 1, max: 2 } } })).toBe(false);
});
