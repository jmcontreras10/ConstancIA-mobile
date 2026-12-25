import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { addDays, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

const { exercises, tabs, train, workout } = resources.en.translation;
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

async function begin(day: string, done: WorkoutExercise[] = []) {
  await workoutsRepo.start(day);
  await workoutsRepo.change((current) => ({ ...current, exercises: done }));
}
const squat: WorkoutExercise = {
  exerciseId: 'squat',
  perSide: false,
  sets: [{ reps: 5, weight: { value: 60, unit: 'kg' } }],
};

beforeEach(async () => {
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await (
    await getDatabase()
  ).execAsync('DELETE FROM profile; DELETE FROM exercises; DELETE FROM workouts');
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

test('does a whole workout, with kg and lb, reps and time', async () => {
  await open('/train');
  await press(train.start);
  await header(workout.title);
  await press(workout.add);
  await type(exercises.search, 'row');
  await press('Dumbbell row');

  await fireEvent.press(await screen.findByRole('checkbox', { name: workout.perSide }));
  await type(workout.weight, '20');
  await type(workout.reps, '10');
  await press(workout.saveSet);
  await savedSet(1, '20 kg per side × 10');

  // The next set suggests the same, and saving accepts it.
  expect(screen.getByLabelText(workout.weight).props.placeholder).toBe('20');
  await press(workout.saveSet);
  await savedSet(2, '20 kg per side × 10');

  await press(workout.add);
  await type(exercises.search, 'plank');
  await press('Plank');
  await type(workout.seconds, '45');
  await fireEvent.press(screen.getByRole('radio', { name: 'lb' }));
  await type(workout.weight, '25');
  await press(workout.saveSet);
  await savedSet(1, '45 s with 25 lb');
  await type(workout.weight, '0');
  await press(workout.saveSet);
  await savedSet(2, '45 s');

  await press(workout.finish);
  await type(workout.name, 'Back');
  await press(workout.finish);
  await header(tabs.train);
  expect(await screen.findByText(train.start)).toBeOnTheScreen();

  expect(await all()).toEqual([
    {
      _id: expect.any(String),
      date: today,
      status: 'finished',
      startedAt: expect.any(String),
      finishedAt: expect.any(String),
      planId: null,
      sessionId: null,
      name: 'Back',
      exercises: [
        {
          exerciseId: 'dumbbell-row',
          perSide: true,
          sets: [
            { reps: 10, weight: { value: 20, unit: 'kg' } },
            { reps: 10, weight: { value: 20, unit: 'kg' } },
          ],
        },
        {
          exerciseId: 'plank',
          perSide: false,
          sets: [{ seconds: 45, weight: { value: 25, unit: 'lb' } }, { seconds: 45 }],
        },
      ],
    },
  ]);
});

test('an unfinished workout is closed as it is and another one starts, in one tap', async () => {
  await begin(addDays(today, -1), [squat, { ...squat, exerciseId: 'plank', sets: [] }]);
  await open('/train');
  expect(await screen.findByText('Yesterday · 1 set')).toBeOnTheScreen();
  await press(train.finishAndStart);

  expect(await screen.findByText(workout.empty)).toBeOnTheScreen();
  const [old, current] = await all();
  expect(old).toMatchObject({ status: 'finished', date: addDays(today, -1), exercises: [squat] });
  expect(current).toMatchObject({ status: 'inProgress', date: today, exercises: [] });
});

test('one without sets is not kept', async () => {
  await begin(addDays(today, -1));
  await open('/train');
  await press(train.finishAndStart);
  await screen.findByText(workout.empty);
  expect(await all()).toEqual([expect.objectContaining({ date: today, status: 'inProgress' })]);
});

test('continues where it was, and discards only after asking', async () => {
  await begin(today, [squat]);
  await open('/train');
  await press(train.continue);
  await savedSet(1, '60 kg × 5');
  await press(workout.finish);
  await press(train.discard);
  expect(await all()).toHaveLength(1);

  await answer(train.discard);
  await header(tabs.train);
  expect(await all()).toEqual([]);
});

test('a saved set can be corrected and deleted', async () => {
  await begin(today, [squat]);
  await open('/workout');
  await press('Set 1');
  expect(await screen.findByLabelText(workout.reps)).toHaveDisplayValue('5');
  await type(workout.reps, '6');
  await press(workout.saveChanges);
  await savedSet(1, '60 kg × 6');

  await press('Set 1');
  await press(workout.deleteSet);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Set 1' })).toBeNull());
  expect((await workoutsRepo.inProgress())?.exercises[0].sets).toEqual([]);
});

test('says what is missing in a set and saves nothing', async () => {
  await begin(today, [{ ...squat, sets: [] }]);
  await open('/workout');
  await type(workout.weight, '5000');
  await press(workout.saveSet);
  expect(screen.getByText('Enter a weight up to 1000 kg, or 0 for none.')).toBeOnTheScreen();
  expect(screen.getByText(workout.errors.reps)).toBeOnTheScreen();
  expect((await workoutsRepo.inProgress())?.exercises[0].sets).toEqual([]);
});

test('moves between exercises with the drawer and the buttons below', async () => {
  await begin(today, [squat, { ...squat, exerciseId: 'plank', sets: [] }]);
  await open('/workout');
  expect(await screen.findByText('Exercise 1 of 2')).toBeOnTheScreen();
  await press('Plank');
  expect(await screen.findByText('Exercise 2 of 2')).toBeOnTheScreen();
  expect(await screen.findByRole('radio', { name: workout.methods.time })).toBeChecked();

  await fireEvent.press(screen.getAllByRole('button', { name: 'Plank' })[0]);
  await header(workout.exercises);
  await press('Squat');
  expect(await screen.findByText('Exercise 1 of 2')).toBeOnTheScreen();
});

test('starts an exercise as it was the last time', async () => {
  await begin(addDays(today, -7), [
    {
      exerciseId: 'dumbbell-row',
      perSide: true,
      sets: [{ reps: 9, weight: { value: 45, unit: 'lb' } }],
    },
  ]);
  await workoutsRepo.change((current) => ({ ...current, status: 'finished' }));
  await begin(today);
  await open('/workout/add');
  await press('Dumbbell row');

  expect(await screen.findByRole('checkbox', { name: workout.perSide })).toBeChecked();
  expect(screen.getByLabelText(workout.weight).props.placeholder).toBe('45');
  expect(screen.getByLabelText(workout.reps).props.placeholder).toBe('9');
  expect(screen.getByRole('radio', { name: 'lb' })).toBeChecked();
});

test('explains Per side without leaving the workout', async () => {
  await begin(today, [squat]);
  await open('/workout');
  await press(workout.perSideInfo);
  expect(await screen.findByText(workout.perSideHelp)).toBeOnTheScreen();
  expect(await workoutsRepo.inProgress()).toMatchObject({ exercises: [squat] });
});

test('keeps a comment, and removes an exercise after asking', async () => {
  await begin(today, [squat]);
  await open('/workout');
  await press(workout.addComment);
  await type(workout.comment, ' Slow ');
  await press(workout.saveComment);
  expect(await screen.findByText('Slow')).toBeOnTheScreen();

  await press(workout.options);
  await answer(workout.remove);
  expect((await workoutsRepo.inProgress())?.exercises).toHaveLength(1);
  await answer(workout.remove);
  expect(await screen.findByText(workout.empty)).toBeOnTheScreen();
});

test('logs an earlier day, with no times', async () => {
  await open('/train');
  await press(train.earlier);
  await press(train.startEarlier);
  expect(await screen.findByText(train.yesterday)).toBeOnTheScreen();
  const current = await workoutsRepo.inProgress();
  expect(current).toMatchObject({ date: addDays(today, -1) });
  expect(current).not.toHaveProperty('startedAt');
});
