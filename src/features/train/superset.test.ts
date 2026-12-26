import { toBlocks, ungroupSingles } from '@/shared/supersets/supersets';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

import type { SessionItem } from './session';
import {
  indexIn,
  plannedSupersetOf,
  readMembers,
  roundsOf,
  saveRound,
  supersetOf,
  writeMembers,
} from './superset';
import { removeSet, replaceSet } from './workout';

const now = new Date('2026-12-20T18:00:00.000Z');
const empty: Workout = {
  _id: 'w1',
  date: '2026-12-20',
  status: 'inProgress',
  planId: null,
  sessionId: null,
  exercises: [],
};
const entry = (exerciseId: string, reps: number | null) => ({
  exerciseId,
  perSide: false,
  set: reps === null ? null : { reps },
});
const setsOf = (workout: Workout) =>
  Object.fromEntries(workout.exercises.map(({ exerciseId, sets }) => [exerciseId, sets]));

test('saves a round of every exercise, and one can be left out', () => {
  const first = saveRound(empty, 1, [entry('bench', 10), entry('row', 12)], now, 'x');
  const second = saveRound(first, 2, [entry('bench', 9)], now, 'x');
  const third = saveRound(second, 3, [entry('bench', 8), entry('row', 11)], now, 'x');

  expect(setsOf(third)).toEqual({
    bench: [
      { reps: 10, round: 1 },
      { reps: 9, round: 2 },
      { reps: 8, round: 3 },
    ],
    row: [
      { reps: 12, round: 1 },
      { reps: 11, round: 3 },
    ],
  });
  expect(third.lastSetAt).toBe(now.toISOString());
  expect(roundsOf(third.exercises)).toEqual([1, 2, 3]);
  expect(indexIn(third.exercises[1], 2)).toBe(-1);
  expect(indexIn(third.exercises[1], 3)).toBe(1);
  expect(supersetOf(third, 'row')).toEqual([{ exerciseId: 'bench' }, { exerciseId: 'row' }]);
});

test('corrects a round in its place, fills a gap and takes one out', () => {
  const two = [1, 2].reduce(
    (workout, round) => saveRound(workout, round, [entry('bench', 10), entry('row', 12)], now),
    empty,
  );
  const later = new Date('2026-12-20T19:00:00.000Z');
  const corrected = saveRound(two, 1, [entry('bench', 7)], later);
  expect(setsOf(corrected).bench).toEqual([
    { reps: 7, round: 1 },
    { reps: 10, round: 2 },
  ]);
  // A correction says nothing about when the last set was done.
  expect(corrected.lastSetAt).toBe(now.toISOString());

  const without = saveRound(corrected, 1, [entry('row', null)], now);
  expect(setsOf(without).row).toEqual([{ reps: 12, round: 2 }]);
  expect(setsOf(saveRound(without, 1, [entry('row', 5)], now)).row).toEqual([
    { reps: 5, round: 1 },
    { reps: 12, round: 2 },
  ]);
  // With its last set, the exercise leaves the workout.
  expect(saveRound(without, 2, [entry('row', null)], now).exercises).toHaveLength(1);
});

test('sets saved outside of the superset have a place in it too', () => {
  const alone: WorkoutExercise = {
    exerciseId: 'bench',
    perSide: false,
    sets: [{ reps: 10 }, { reps: 9 }],
  };
  const joined = saveRound({ ...empty, exercises: [alone] }, 3, [entry('bench', 8)], now);
  expect(setsOf(joined).bench?.map(({ round }) => round)).toEqual([1, 2, 3]);
  // Correcting or deleting one from the history keeps the others in their round.
  expect(setsOf(replaceSet(joined, 'bench', 1, { reps: 6 })).bench?.[1]).toEqual({
    reps: 6,
    round: 2,
  });
  expect(roundsOf(removeSet(joined, 'bench', 0).exercises)).toEqual([2, 3]);
});

test('keeps the members in the address, with what they replace', () => {
  const members = [{ exerciseId: 'squat', replaces: 'leg-press' }, { exerciseId: 'plank' }];
  expect(readMembers(writeMembers(members))).toEqual(members);
  expect(readMembers(undefined)).toEqual([]);
});

test('a planned superset leaves out what is skipped, unless it is the one opened', () => {
  const item = (exerciseId: string, skipped = false): SessionItem => ({
    exerciseId,
    skipped,
    planned: { exerciseId, supersetId: 'x', method: 'classic', sets: 3, reps: 10 },
  });
  const [bench, row] = [item('bench'), item('row', true)];
  expect(plannedSupersetOf([bench, row], bench)).toEqual([]);
  expect(plannedSupersetOf([bench, row], row).map(({ exerciseId }) => exerciseId)).toEqual([
    'bench',
    'row',
  ]);
});

test('a superset needs two exercises', () => {
  const list = [
    { id: 'a', supersetId: 'x' },
    { id: 'b', supersetId: 'x' },
    { id: 'c' },
    { id: 'd', supersetId: 'y' },
  ];
  expect(toBlocks(list, ({ supersetId }) => supersetId)).toEqual([
    { supersetId: 'x', items: [list[0], list[1]] },
    { items: [list[2]] },
    { items: [list[3]] },
  ]);
  expect(ungroupSingles(list).map(({ supersetId }) => supersetId)).toEqual([
    'x',
    'x',
    undefined,
    undefined,
  ]);
});
