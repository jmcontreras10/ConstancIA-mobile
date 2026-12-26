import { formatDuration } from '@/shared/dates/duration';
import type { WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import {
  checkSet,
  type SetDraft,
  startingMethod,
  startingUnit,
  suggestedSet,
  toDraft,
} from './setDraft';

const draft = (changes: Partial<SetDraft> = {}): SetDraft => ({
  weight: '',
  unit: 'kg',
  reps: '',
  minutes: '',
  seconds: '',
  ...changes,
});
const twenty: WorkoutSet = { reps: 10, weight: { value: 20, unit: 'kg' } };
const last: WorkoutExercise = {
  exerciseId: 'row',
  perSide: true,
  sets: [{ reps: 12, weight: { value: 45, unit: 'lb' } }, { reps: 6 }],
};

describe('how an exercise starts', () => {
  test('reps or time: today, then the last time, then how it is usually done', () => {
    expect(startingMethod([{ seconds: 45 }], last, false)).toBe('time');
    expect(startingMethod([], last, true)).toBe('reps');
    expect(startingMethod([], null, true)).toBe('time');
    expect(startingMethod([], null, false)).toBe('reps');
  });

  test('suggests the previous set, or the first one of the last time', () => {
    expect(suggestedSet([twenty], last, 'reps')).toBe(twenty);
    expect(suggestedSet([], last, 'reps')).toBe(last.sets[0]);
    expect(suggestedSet([], last, 'time')).toBeNull();
    expect(suggestedSet([], null, 'reps')).toBeNull();
  });

  test('keeps the last unit used', () => {
    expect(startingUnit([twenty, { reps: 5 }], last, 'lb')).toBe('kg');
    expect(startingUnit([], last, 'kg')).toBe('lb');
    expect(startingUnit([], null, 'lb')).toBe('lb');
  });
});

describe('checking a set', () => {
  test('an empty box takes its suggestion', () => {
    expect(checkSet('reps', draft(), twenty)).toEqual({ set: twenty });
    expect(checkSet('reps', draft({ reps: '8' }), twenty).set).toEqual({ ...twenty, reps: 8 });
  });

  test('0 means no weight, and a suggestion in another unit does not count', () => {
    expect(checkSet('reps', draft({ weight: '0' }), twenty).set).toEqual({ reps: 10 });
    expect(checkSet('reps', draft({ unit: 'lb' }), twenty).set).toEqual({ reps: 10 });
  });

  test('keeps the weight exactly as typed, in its unit', () => {
    expect(checkSet('reps', draft({ weight: '22,5', unit: 'lb', reps: '8' }), null).set).toEqual({
      reps: 8,
      weight: { value: 22.5, unit: 'lb' },
    });
  });

  test('a time with a weight or without it', () => {
    expect(checkSet('time', draft({ seconds: '45', weight: '10' }), null).set).toEqual({
      seconds: 45,
      weight: { value: 10, unit: 'kg' },
    });
    expect(checkSet('time', draft({ seconds: '90' }), null).set).toEqual({ seconds: 90 });
    expect(checkSet('time', draft({ minutes: '1' }), { seconds: 45 }).set).toEqual({ seconds: 60 });
    expect(checkSet('time', draft(), { seconds: 45 }).set).toEqual({ seconds: 45 });
  });

  test.each([
    ['reps', draft(), ['reps']],
    ['reps', draft({ reps: '0' }), ['reps']],
    ['reps', draft({ reps: '8.5' }), ['reps']],
    ['reps', draft({ reps: '8', weight: 'x' }), ['weight']],
    ['reps', draft({ weight: '1001' }), ['weight', 'reps']],
    ['time', draft(), ['time']],
    ['time', draft({ seconds: '0' }), ['time']],
    ['time', draft({ minutes: '1', seconds: '60' }), ['time']],
  ] as const)('rejects %s %j', (method, typed, errors) => {
    expect(checkSet(method, typed, null)).toEqual({ set: null, errors });
  });
});

test('writes a set back in its boxes', () => {
  expect(toDraft({ seconds: 90, weight: { value: 7.5, unit: 'lb' } }, 'kg', 'es')).toEqual(
    draft({ weight: '7,5', unit: 'lb', minutes: '1', seconds: '30' }),
  );
  expect(toDraft(null, 'lb', 'en')).toEqual(draft({ unit: 'lb' }));
});

test('writes a time', () => {
  expect([45, 60, 90, 5400].map(formatDuration)).toEqual(['45 s', '1 min', '1 min 30 s', '90 min']);
});
