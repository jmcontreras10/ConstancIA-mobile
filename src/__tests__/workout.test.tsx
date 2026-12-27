import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { addDays, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

const { exercises, history, result, tabs, train, workout } = resources.en.translation;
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

  await press(workout.finishExercise);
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

  await press(workout.finishExercise);
  await press('Workout · 2');
  await press(workout.finish);
  await type(workout.name, 'Back');
  await press(workout.save);

  // 2 sets of 10 reps at 20 kg per side. The timed sets add nothing.
  await header(result.title);
  expect(await screen.findByText('400 kg')).toBeOnTheScreen();
  expect(screen.getByText('You lifted the equivalent of 2 motorcycles.')).toBeOnTheScreen();
  expect(screen.getByText('0 min')).toBeOnTheScreen();
  await press(result.done);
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
  await begin(addDays(today, -1), [squat]);
  await open('/train');
  expect(await screen.findByText('Yesterday · 1 set')).toBeOnTheScreen();
  await press(train.finishAndStart);

  await header(workout.add);
  const [old, current] = await all();
  expect(old).toMatchObject({ status: 'finished', date: addDays(today, -1), exercises: [squat] });
  expect(current).toMatchObject({ status: 'inProgress', date: today, exercises: [] });
});

test('one without sets leaves no trace', async () => {
  await begin(addDays(today, -1));
  await open('/train');
  await press(train.start);
  await header(workout.add);
  expect(await all()).toEqual([expect.objectContaining({ date: today, status: 'inProgress' })]);

  await press(tabs.train);
  expect(await screen.findByText(train.start)).toBeOnTheScreen();
  expect(screen.queryByText(train.unfinished)).toBeNull();
});

test('an exercise can be changed before its first set, with nothing to undo', async () => {
  await open('/train');
  await press(train.start);
  await type(exercises.search, 'row');
  await press('Barbell row');
  await header('Barbell row');
  expect(screen.getByText(workout.notAdded)).toBeOnTheScreen();
  expect((await workoutsRepo.inProgress())?.exercises).toEqual([]);

  // The picker opens as it was left.
  await press(workout.exercises);
  expect(await screen.findByLabelText(exercises.search)).toHaveDisplayValue('row');
  await press('Dumbbell row');
  await header('Dumbbell row');
});

test('finishing an exercise goes back to the picker, as at the start and with it marked', async () => {
  await begin(today);
  await open('/workout');
  await type(exercises.search, 'squat');
  await press('Squat');
  await header('Squat');
  expect(screen.queryByRole('button', { name: workout.finishExercise })).toBeNull();
  await type(workout.reps, '5');
  await press(workout.saveSet);
  await savedSet(1, '5 reps');
  expect(screen.queryByRole('button', { name: 'Workout · 1' })).toBeNull();

  await press(workout.finishExercise);
  expect(await screen.findByLabelText(exercises.search)).toHaveDisplayValue('');
  expect(screen.getByRole('button', { name: 'Workout · 1' })).toBeOnTheScreen();
  const values = screen
    .getAllByRole('button', { name: 'Squat' })
    .map((each) => each.props.accessibilityValue.text);
  // One in the picker, and one in the panel.
  expect(values).toContain(`${exercises.groups.quads} · 1 set`);
});

test('finishing an exercise saves the set that is written, or says what is missing', async () => {
  await begin(today, [squat]);
  await open('/workout?exercise=squat');
  await savedSet(1, '60 kg × 5');
  await type(workout.reps, '0');
  await press(workout.finishExercise);
  expect(await screen.findByText(workout.errors.reps)).toBeOnTheScreen();

  await type(workout.reps, '4');
  await press(workout.finishExercise);
  await header(workout.add);
  expect((await workoutsRepo.inProgress())?.exercises[0].sets).toEqual([
    ...squat.sets,
    { reps: 4, weight: { value: 60, unit: 'kg' } },
  ]);
});

test('continues in the picker, and discards only after asking', async () => {
  await begin(today, [squat]);
  await open('/train');
  await press(train.continue);
  await header(workout.add);
  await press('Workout · 1');
  await press(workout.finish);
  await press(train.discard);
  expect(await all()).toHaveLength(1);

  await answer(train.discard);
  await header(tabs.train);
  expect(await all()).toEqual([]);
});

test('a saved set can be corrected and deleted', async () => {
  await begin(today, [squat]);
  await open('/workout?exercise=squat');
  await press('Set 1');
  expect(await screen.findByLabelText(workout.reps)).toHaveDisplayValue('5');
  await type(workout.reps, '6');
  await press(workout.saveChanges);
  await savedSet(1, '60 kg × 6');

  await press('Delete set 1');
  await answer(workout.deleteSet);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Set 1' })).toBeNull());
  expect((await workoutsRepo.inProgress())?.exercises).toEqual([]);
});

test('a set saved by mistake is deleted with its trash button, after asking', async () => {
  await begin(today, [{ ...squat, sets: [{ reps: 5 }, { reps: 55 }, { reps: 6 }] }]);
  await open('/workout?exercise=squat');
  await press('Delete set 2');
  await savedSet(3, '6 reps');
  await answer(workout.deleteSet);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Set 3' })).toBeNull());
  expect((await workoutsRepo.inProgress())?.exercises[0]?.sets).toEqual([{ reps: 5 }, { reps: 6 }]);
});

test('says what is missing in a set and saves nothing', async () => {
  await begin(today);
  await open('/workout?exercise=squat');
  await type(workout.weight, '5000');
  await press(workout.saveSet);
  expect(screen.getByText('Enter a weight up to 1000 kg, or 0 for none.')).toBeOnTheScreen();
  expect(screen.getByText(workout.errors.reps)).toBeOnTheScreen();
  expect((await workoutsRepo.inProgress())?.exercises).toEqual([]);
});

test('the side panel goes back to any exercise, and removes one after asking', async () => {
  const plank = { ...squat, exerciseId: 'plank', sets: [{ seconds: 45 }] };
  await begin(today, [squat, plank]);
  await open('/workout');
  // The picker and the panel both have a button for it.
  const inPanel = async (value: string) => {
    await press('Workout · 2');
    return screen
      .getAllByRole('button', { name: 'Plank' })
      .filter((each) => each.props.accessibilityValue.text === value)[0];
  };
  await fireEvent.press(await inPanel('1 set'));
  await header('Plank');
  await savedSet(1, '45 s');
  await press(workout.finishExercise);
  await header(workout.add);

  await press('Workout · 2');
  await press('Remove Plank');
  expect((await workoutsRepo.inProgress())?.exercises).toHaveLength(2);
  await answer(workout.remove);
  expect(await screen.findByText('Today · 1 set')).toBeOnTheScreen();
  expect((await workoutsRepo.inProgress())?.exercises).toEqual([squat]);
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
  await open('/workout');
  await press('Dumbbell row');

  expect(await screen.findByRole('checkbox', { name: workout.perSide })).toBeChecked();
  expect(screen.getByLabelText(workout.weight).props.placeholder).toBe('45');
  expect(screen.getByLabelText(workout.reps).props.placeholder).toBe('9');
  expect(screen.getByRole('radio', { name: 'lb' })).toBeChecked();
});

test('explains Per side without leaving the workout', async () => {
  await begin(today, [squat]);
  await open('/workout?exercise=squat');
  await press(workout.perSideInfo);
  expect(await screen.findByText(workout.perSideHelp)).toBeOnTheScreen();
  expect(await workoutsRepo.inProgress()).toMatchObject({ exercises: [squat] });
});

test('keeps a comment, with its lines', async () => {
  await begin(today, [squat]);
  await open('/workout?exercise=squat');
  await press(workout.addComment);
  await type(workout.comment, ' Slow\nand steady ');
  // The return key adds a line, and the button above the keyboard closes it and saves.
  await press(resources.en.translation.date.done);
  expect(await screen.findByText('Slow\nand steady')).toBeOnTheScreen();

  expect((await workoutsRepo.inProgress())?.exercises[0].comment).toBe('Slow\nand steady');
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

const at = (hour: number, minutes: number) => {
  const [year, month, day] = addDays(today, -1).split('-').map(Number);
  return new Date(year, month - 1, day, hour, minutes).toISOString();
};

/** A finished workout of yesterday, from 6:00 p.m. to 6:52 p.m. */
async function finished(done: WorkoutExercise[], changes: Partial<Workout> = {}) {
  await begin(addDays(today, -1), done);
  await workoutsRepo.change((current) => ({
    ...current,
    status: 'finished',
    startedAt: at(18, 0),
    finishedAt: at(18, 52),
    ...changes,
  }));
}

test('30 minutes of swimming are in the history, with their time instead of a load', async () => {
  await finished([{ exerciseId: 'swimming', perSide: false, sets: [{ seconds: 1800 }] }]);
  await open('/train');
  await press(train.history);
  const row = await screen.findByRole('button', { name: 'Swimming' });
  expect(row).toHaveAccessibilityValue({ text: 'Yesterday · Free · 52 min' });

  await fireEvent.press(row);
  await header(history.workout);
  expect(await screen.findByText(result.time)).toBeOnTheScreen();
  expect(screen.getAllByText('30 min').length).toBeGreaterThan(0);
  expect(screen.queryByText(result.load)).toBeNull();
});

test('a workout logged for an earlier day shows no duration and has no time to correct', async () => {
  await finished([squat], { startedAt: undefined, finishedAt: undefined, name: 'Legs' });
  await open('/history');
  const row = await screen.findByRole('button', { name: 'Legs' });
  expect(row).toHaveAccessibilityValue({ text: 'Yesterday · Free' });
  await fireEvent.press(row);
  await header('Legs');
  expect(await screen.findByText('300 kg')).toBeOnTheScreen();
  expect(screen.queryByText(result.duration)).toBeNull();
  await press(history.editNoTime);
  await header(history.editNoTime);
  expect(screen.queryByText(history.finishedAt)).toBeNull();
});

test('a finished workout can be corrected, with its sets, comment and per side in view', async () => {
  const row = { ...squat, exerciseId: 'dumbbell-row', perSide: true, comment: 'Slow' };
  await finished([row]);
  const [{ _id: id }] = await all();
  await open(`/history/${id}`);
  const inList = await screen.findByRole('button', { name: 'Dumbbell row' });
  expect(inList).toHaveAccessibilityValue({ text: '60 kg per side × 5. Slow' });

  await fireEvent.press(inList);
  await press('Set 1');
  await type(workout.reps, '6');
  await press(workout.saveChanges);
  await savedSet(1, '60 kg per side × 6');
  await press(workout.finishExercise);
  await header(history.workout);
  expect(await screen.findByText('360 kg')).toBeOnTheScreen();

  await press(history.edit);
  await type(workout.name, 'Back');
  await press(workout.saveChanges);
  await header('Back');
  expect(await workoutsRepo.get(id)).toMatchObject({
    status: 'finished',
    finishedAt: at(18, 52),
    name: 'Back',
  });
});

test('a forgotten exercise can be added to a finished workout', async () => {
  await finished([squat]);
  const [{ _id: id }] = await all();
  await open(`/history/${id}`);
  await press(workout.add);
  await type(exercises.search, 'plank');
  await press('Plank');
  await type(workout.seconds, '45');
  await press(workout.saveSet);
  await savedSet(1, '45 s');
  await press(workout.finishExercise);
  await header(history.workout);
  expect((await workoutsRepo.get(id))?.exercises).toEqual([
    squat,
    { exerciseId: 'plank', perSide: false, sets: [{ seconds: 45 }] },
  ]);
});

test('without its last set, a finished workout can only be deleted, after asking', async () => {
  await finished([squat]);
  const [{ _id: id }] = await all();
  await open(`/history/${id}`);
  await press('Remove Squat');
  await answer(workout.remove);
  expect(alert.mock.lastCall?.[1]).toBe(history.lastSet);
  expect((await workoutsRepo.get(id))?.exercises).toEqual([squat]);

  await answer(history.delete);
  await header(history.title);
  expect(await screen.findByText(history.empty)).toBeOnTheScreen();
  expect(await all()).toEqual([]);
});

test('the history of an exercise is the same one in both languages', async () => {
  await finished([{ ...squat, sets: [...squat.sets, { reps: 8 }] }]);
  await begin(today, [squat]);
  await open('/workout?exercise=squat');
  await press(workout.history);
  await header('History: Squat');
  expect(await screen.findByText('60 kg × 5 | 8 reps')).toBeOnTheScreen();

  await act(async () => {
    await i18n.changeLanguage('es');
  });
  expect(await screen.findByText('Ayer')).toBeOnTheScreen();
  expect(screen.getByText('60 kg × 5 | 8 reps')).toBeOnTheScreen();
});

test('a number box leaves out what is not part of a number', async () => {
  await begin(today);
  await open('/workout?exercise=squat');
  await type(workout.weight, '22,5 kg');
  expect(screen.getByLabelText(workout.weight)).toHaveDisplayValue('22,5');
  expect(screen.getByLabelText(workout.weight).props.returnKeyType).toBe('done');
});
