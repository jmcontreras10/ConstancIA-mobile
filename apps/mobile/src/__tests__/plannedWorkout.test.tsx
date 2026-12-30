import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { addDays, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import type { LockedPlan } from '@/shared/types/plan';
import type { Workout } from '@/shared/types/workout';

const { exercises, history, result, train, workout } = resources.en.translation;
const today = toLocalDay(new Date());

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
const header = (name: string) => screen.findByRole('header', { name });
const savedSet = (number: number, text: string) =>
  waitFor(() =>
    expect(screen.getByRole('button', { name: `Set ${number}` })).toHaveAccessibilityValue({
      text,
    }),
  );

let alert: jest.SpyInstance;
const answer = async (text: string) => {
  const buttons = alert.mock.lastCall?.[2] as AlertButton[];
  await act(async () => buttons.find((each) => each.text === text)?.onPress?.());
};

async function all(): Promise<Workout[]> {
  const rows = await (
    await getDatabase()
  ).getAllAsync<{ doc: string }>('SELECT doc FROM workouts ORDER BY rowid');
  return rows.map(({ doc }) => JSON.parse(doc) as Workout);
}

const legs = '0b0f6c1e-54c8-4d5c-8a0a-4d3a7a0f1a01';
const push = '0b0f6c1e-54c8-4d5c-8a0a-4d3a7a0f1a02';

/** An active plan with two sessions. */
async function savePlan(): Promise<LockedPlan> {
  const id = await plansRepo.draft();
  await plansRepo.changeNext(id, () => ({
    _id: id,
    status: 'active',
    name: 'Strength',
    startDate: addDays(today, -10),
    estimatedEndDate: addDays(today, 60),
    endDate: null,
    sessions: [
      {
        _id: legs,
        name: 'Legs',
        exercises: [
          { exerciseId: 'leg-press', method: 'classic', sets: 4, reps: 10 },
          { exerciseId: 'plank', method: 'time', sets: 3, seconds: 45 },
        ],
      },
      {
        _id: push,
        name: 'Push',
        exercises: [{ exerciseId: 'bench-press', method: 'classic', sets: 3, reps: 8 }],
      },
    ],
  }));
  return (await plansRepo.get(id)) as LockedPlan;
}

const progress = (text: string) =>
  waitFor(() =>
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue(
      expect.objectContaining({ text }),
    ),
  );

beforeEach(async () => {
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await (
    await getDatabase()
  ).execAsync(
    'DELETE FROM profile; DELETE FROM exercises; DELETE FROM workouts; DELETE FROM plans',
  );
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  await profileRepo.create({
    name: 'Alex',
    dateOfBirth: '1990-05-21',
    height: { value: 174.5, unit: 'cm' },
    language: 'en',
    preferredUnits: { weight: 'kg', length: 'cm' },
  });
});

afterEach(() => jest.restoreAllMocks());

test('follows a session, with the reps that were really done', async () => {
  const { _id } = await savePlan();
  await open('/train');
  expect(await screen.findAllByText(train.neverDone)).toHaveLength(2);
  await press('Start Legs');
  await header('Legs');
  await progress('0 of 2');

  await press('Leg press');
  expect(await screen.findByText('Plan: 10 reps')).toBeOnTheScreen();
  await type(workout.weight, '100');
  // The planned reps are suggested, and saving accepts them.
  expect(screen.getByLabelText(workout.reps).props.placeholder).toBe('10');
  await press(workout.saveSet);
  await savedSet(1, '100 kg × 10');
  await press(workout.saveSet);
  await savedSet(2, '100 kg × 10');
  await type(workout.weight, '95');
  await type(workout.reps, '9');
  await press(workout.saveSet);
  await savedSet(3, '95 kg × 9');
  expect(screen.getByLabelText(workout.reps).props.placeholder).toBe('10');
  await type(workout.weight, '90');
  await type(workout.reps, '7');
  await press(workout.saveSet);
  await savedSet(4, '90 kg × 7');
  await press(workout.finishExercise);

  await header('Legs');
  await progress('1 of 2');
  expect(screen.getByText('4 × 10 reps · 4 of 4 sets')).toBeOnTheScreen();
  await press(workout.finish);
  await press(workout.save);
  await header(result.title);

  const [saved] = await all();
  expect(saved).toMatchObject({ status: 'finished', planId: _id, sessionId: legs });
  expect(saved?.exercises.map(({ sets }) => sets.map((set) => 'reps' in set && set.reps))).toEqual([
    [10, 10, 9, 7],
  ]);

  // The other session is suggested the next time.
  await press(result.done);
  expect(await screen.findByRole('button', { name: 'Start Push' })).toBeOnTheScreen();
  expect(screen.getByText('Last time: Today')).toBeOnTheScreen();
});

test('replaces and skips for today only, and the history shows it', async () => {
  const before = await savePlan();
  await open('/train');
  await press('Start Legs');
  await press('Leg press');
  await press(workout.replace);
  await header('Replace Leg press');
  await type(exercises.search, 'plank');
  await press('Plank');
  expect(alert).toHaveBeenLastCalledWith('Plank is already in this session', workout.chooseOther);
  await type(exercises.search, 'squat');
  await press('Squat');

  expect(await screen.findByText('Plan: 10 reps')).toBeOnTheScreen();
  await type(workout.weight, '80');
  await press(workout.saveSet);
  await savedSet(1, '80 kg × 10');
  await press(workout.saveSet);
  await savedSet(2, '80 kg × 10');
  await press(workout.saveSet);
  await savedSet(3, '80 kg × 10');
  await press(workout.addComment);
  await type(workout.comment, 'Good depth');
  await press(workout.saveComment);
  await press(workout.finishExercise);

  expect(await screen.findByText('Instead of Leg press')).toBeOnTheScreen();
  expect(screen.getByText('4 × 10 reps · 3 of 4 sets')).toBeOnTheScreen();
  await press('Plank');
  await press(workout.skip);
  await progress('1 of 1');
  expect(screen.getByText(workout.skipped)).toBeOnTheScreen();

  await press(workout.finish);
  await press(workout.save);
  await header(result.title);
  const [saved] = await all();
  expect(saved?.exercises).toEqual([
    expect.objectContaining({ exerciseId: 'squat', replacesExerciseId: 'leg-press' }),
  ]);
  expect(saved?.exercises[0]?.sets).toHaveLength(3);
  expect(saved).not.toHaveProperty('skipped');
  expect(await plansRepo.get(before._id)).toEqual(before);

  // Closing the plan does not change what was saved.
  await plansRepo.close(before._id, { status: 'finished', endDate: today });
  expect(await all()).toEqual([saved]);
  await screen.unmount();
  await open(`/history/${saved?._id}`);
  await header('Legs');
  expect(await screen.findByText('Instead of Leg press')).toBeOnTheScreen();
  expect(screen.getByText('Good depth')).toBeOnTheScreen();
  expect(
    screen.getByLabelText(`Set 1. ${history.planned}: 10 reps. ${history.done}: 80 kg × 10`),
  ).toBeOnTheScreen();
  expect(
    screen.getByLabelText(`Set 4. ${history.planned}: 10 reps. ${history.done}: –`),
  ).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: history.notDone })).toBeOnTheScreen();
  expect(screen.getByText('Plank · 3 × 45 s')).toBeOnTheScreen();
});

test('brings a skipped exercise back, and adds one that is not in the plan', async () => {
  await savePlan();
  await open('/train');
  await press('Start Legs');
  await press('Plank');
  await press(workout.skip);
  await progress('0 of 1');
  await press('Plank');
  expect(await screen.findByRole('button', { name: workout.skip })).toBeOnTheScreen();
  await press('Legs');
  await progress('0 of 2');

  await press(workout.add);
  await type(exercises.search, 'row');
  await press('Dumbbell row');
  await type(workout.reps, '12');
  await press(workout.saveSet);
  await savedSet(1, '12 reps');
  await press(workout.finishExercise);
  await progress('1 of 3');
  expect(screen.getByText('Added · 1 set')).toBeOnTheScreen();

  await press('Remove Dumbbell row');
  await answer(workout.remove);
  await progress('0 of 2');
});

test('with a plan, a free workout and an unfinished one are still possible', async () => {
  await savePlan();
  await open('/train');
  await press(train.freeWorkout);
  await type(exercises.search, 'bench');
  await press('Bench press');
  await type(workout.weight, '60');
  await type(workout.reps, '10');
  await press(workout.saveSet);
  await savedSet(1, '60 kg × 10');
  await screen.unmount();

  // Closing it goes to the sessions, instead of starting one that was not chosen.
  await open('/train');
  await press(train.finishAndStart);
  await press('Push');
  await header('Push');
  const [free, current] = await all();
  expect(free).toMatchObject({ status: 'finished', planId: null, sessionId: null });
  expect(current).toMatchObject({ status: 'inProgress', sessionId: push });

  // What was done without the plan is in the history of the exercise, and suggests its weight.
  await press('Bench press');
  expect((await screen.findByLabelText(workout.weight)).props.placeholder).toBe('60');
  expect(screen.getByLabelText(workout.reps).props.placeholder).toBe('8');
  await press(workout.history);
  expect(await screen.findByText('60 kg × 10')).toBeOnTheScreen();
});

test('logs a session on an earlier day', async () => {
  await savePlan();
  await open('/train');
  await press(train.earlier);
  await press('Start Legs');
  await header('Legs');
  const [saved] = await all();
  expect(saved).toMatchObject({ date: addDays(today, -1), sessionId: legs });
  expect(saved).not.toHaveProperty('startedAt');
});
