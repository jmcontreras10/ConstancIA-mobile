import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { finishWorkout } from '@/features/train/workout';
import { addDays, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { PlanDraft, PlanExercise } from '@/shared/types/plan';

const { exercises, result, superset, train, workout } = resources.en.translation;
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
const weight = (name: string) => `${name}: ${workout.weight}`;
const reps = (name: string) => `${name}: ${workout.reps}`;

const push = '0b0f6c1e-54c8-4d5c-8a0a-4d3a7a0f1a02';
const planned = (exerciseId: string, sets: number, supersetId?: string): PlanExercise => ({
  exerciseId,
  supersetId,
  method: 'classic',
  sets,
  reps: 10,
});

async function saveDraft(list: PlanExercise[]) {
  const id = await plansRepo.draft();
  await plansRepo.changeNext(id, (draft) => ({
    ...(draft as PlanDraft),
    name: 'Strength',
    startDate: addDays(today, -10),
    estimatedEndDate: addDays(today, 60),
    sessions: [{ _id: push, name: 'Push', exercises: list }],
  }));
  return id;
}

async function savePlan(list: PlanExercise[]) {
  const id = await saveDraft(list);
  await plansRepo.startNext(id, (plan) => ({ ...plan, status: 'active', endDate: null }) as never);
}

beforeEach(async () => {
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

test('groups exercises of a plan and separates them again', async () => {
  const id = await saveDraft([planned('bench-press', 4), planned('plank', 3), planned('squat', 3)]);
  const groups = async () => {
    const plan = await plansRepo.get(id);
    return plan?.sessions[0]?.exercises.map(({ exerciseId, supersetId }) => [
      exerciseId,
      Boolean(supersetId),
    ]);
  };
  await open(`/plans/${id}/session?session=${push}`);
  await press(superset.group);
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Bench press' }));
  expect(screen.queryByRole('button', { name: 'Group 1 exercises' })).toBeNull();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Squat' }));
  await press('Group 2 exercises');

  await screen.findByRole('button', { name: superset.ungroup });
  expect(await groups()).toEqual([
    ['bench-press', true],
    ['squat', true],
    ['plank', false],
  ]);
  await press(superset.ungroup);
  await waitFor(() => expect(screen.queryByText(superset.two)).toBeNull());
  expect(await groups()).toEqual([
    ['bench-press', false],
    ['squat', false],
    ['plank', false],
  ]);
});

test('logs a superset of the plan, with one left out of a set', async () => {
  await savePlan([planned('bench-press', 3, 'x'), planned('squat', 2, 'x')]);
  await open('/train');
  await press('Start Push');
  await press('Squat');
  await header(superset.two);

  await type(weight('Bench press'), '60');
  await type(weight('Squat'), '80');
  await type(reps('Squat'), '8');
  await press('Save set 1');
  await savedSet(1, 'Bench press 60 kg × 10. Squat 80 kg × 8');

  await press('Options for Squat');
  await press(superset.leaveOut);
  expect(await screen.findByText(superset.leftOut)).toBeOnTheScreen();
  await press('Save set 2');
  await savedSet(2, 'Bench press 60 kg × 10');

  await press('Save set 3');
  await savedSet(3, 'Bench press 60 kg × 10. Squat 80 kg × 10');

  // Correcting the second one puts it back.
  await press('Set 2');
  await press(superset.include);
  await type(reps('Squat'), '6');
  await type(weight('Squat'), '70');
  await press(workout.saveChanges);
  await savedSet(2, 'Bench press 60 kg × 10. Squat 70 kg × 6');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Delete set 3');
  await act(async () => alert.mock.lastCall?.[2]?.[1]?.onPress?.());
  alert.mockRestore();
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Set 3' })).toBeNull());

  // The squat has its two sets, so only the other one is asked for.
  expect(await screen.findByText(superset.leftOut)).toBeOnTheScreen();
  // What is written is saved when finishing.
  await type(reps('Bench press'), '7');
  await press('Finish superset');
  await header('Push');
  expect(await screen.findByText('3 × 10 reps · 3 of 3 sets')).toBeOnTheScreen();
  expect(screen.getByText('2 × 10 reps · 2 of 2 sets')).toBeOnTheScreen();
  expect(screen.getByText(superset.two)).toBeOnTheScreen();

  await press(workout.finish);
  await press(workout.save);
  await header(result.title);
  const [saved] = await workoutsRepo.finished();
  expect(saved?.exercises.map(({ sets }) => sets.map((set) => 'reps' in set && set.reps))).toEqual([
    [10, 10, 7],
    [8, 6],
  ]);
  // The plan already says that they go together.
  expect(saved?.exercises.some((each) => each.supersetId)).toBe(false);
  expect((await workoutsRepo.lastOf('squat'))?.sets).toHaveLength(2);
  await screen.unmount();
  await open(`/history/${saved?._id}`);
  expect(await screen.findByText(superset.two)).toBeOnTheScreen();
});

test('replaces and skips inside a superset, for today only', async () => {
  await savePlan([
    planned('bench-press', 3, 'x'),
    planned('squat', 3, 'x'),
    planned('leg-press', 3, 'x'),
  ]);
  await open('/train');
  await press('Start Push');
  await press('Bench press');
  await press('Options for Squat');
  await press(workout.replace);
  await type(exercises.search, 'dumbbell row');
  await press('Dumbbell row');
  expect(await screen.findByText('Instead of Squat')).toBeOnTheScreen();
  await press('Options for Leg press');
  await press(workout.skip);
  await waitFor(() => expect(screen.queryByText('Leg press')).toBeNull());
  await press('Save set 1');
  await savedSet(1, 'Bench press 10 reps. Dumbbell row 10 reps');
  expect((await workoutsRepo.inProgress())?.exercises[1]).toMatchObject({
    exerciseId: 'dumbbell-row',
    replacesExerciseId: 'squat',
  });

  // Skipping all but one leaves an exercise like any other, and tapping it brings it back.
  await press('Finish superset');
  await press('Leg press');
  await header(superset.three);
  expect(await screen.findByLabelText(weight('Leg press'))).toBeOnTheScreen();
});

test('groups exercises in a free workout', async () => {
  await open('/train');
  await press(train.start);
  await type(exercises.search, 'bench');
  await press('Bench press');
  await press(superset.groupWith);
  await header(superset.groupWith);
  await type(exercises.search, 'squat');
  await press('Squat');
  await header(superset.two);

  // Without a suggestion, the reps are needed for both.
  await type(reps('Bench press'), '10');
  await press('Save set 1');
  expect(await screen.findByText(workout.errors.reps)).toBeOnTheScreen();
  expect((await workoutsRepo.inProgress())?.exercises).toEqual([]);
  await type(reps('Squat'), '12');
  await press('Save set 1');
  await savedSet(1, 'Bench press 10 reps. Squat 12 reps');
  expect(screen.queryByRole('button', { name: superset.addAnother })).toBeNull();
  await press('Finish superset');

  // Choosing one of them opens both again, from the picker and from the side panel.
  for (const place of [0, 1]) {
    await header(workout.add);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Squat' })).toHaveLength(2));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Squat' })[place]!);
    await header(superset.two);
    await savedSet(1, 'Bench press 10 reps. Squat 12 reps');
    await press('Finish superset');
  }
  const saved = (await workoutsRepo.inProgress())?.exercises ?? [];
  expect(saved[0]?.supersetId).toBeTruthy();
  expect(saved[1]?.supersetId).toBe(saved[0]?.supersetId);
});

async function logged(exerciseIds: string[]) {
  await workoutsRepo.start(today);
  await workoutsRepo.change((latest) => ({
    ...latest,
    exercises: exerciseIds.map((exerciseId) => ({
      exerciseId,
      perSide: false,
      sets: [{ reps: 10 }, { reps: 8 }],
    })),
  }));
}
const check = async (name: string) =>
  fireEvent.press(await screen.findByRole('checkbox', { name }));

test('groups exercises already logged in the workout in progress', async () => {
  await logged(['bench-press', 'squat', 'plank']);
  await open('/workout?exercise=squat');
  // The one it was opened from is already chosen.
  await press(superset.groupWith);
  await check('Bench press');
  await press('Group 2 exercises');
  await header(superset.two);
  await savedSet(2, 'Bench press 8 reps. Squat 8 reps');
  await press('Save set 3');
  await savedSet(3, 'Bench press 8 reps. Squat 8 reps');

  // One saved by mistake is deleted from both, after asking.
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Save set 4');
  await savedSet(4, 'Bench press 8 reps. Squat 8 reps');
  await press('Delete set 1');
  expect(alert).toHaveBeenCalledWith('Delete set 1?', superset.deleteMessage, expect.anything());
  await act(async () => alert.mock.lastCall?.[2]?.[1]?.onPress?.());
  alert.mockRestore();
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Set 4' })).toBeNull());
  await savedSet(1, 'Bench press 8 reps. Squat 8 reps');
  const saved = (await workoutsRepo.inProgress())?.exercises ?? [];
  expect(saved.map(({ exerciseId, sets }) => [exerciseId, sets.length])).toEqual([
    ['bench-press', 3],
    ['squat', 3],
    ['plank', 2],
  ]);
});

test('groups and separates the exercises of a finished workout', async () => {
  await logged(['bench-press', 'squat']);
  const { _id } = (await workoutsRepo.inProgress())!;
  await workoutsRepo.change((latest) => finishWorkout(latest, new Date()));
  await open(`/history/${_id}`);
  await press(superset.group);
  await check('Bench press');
  await check('Squat');
  await press('Group 2 exercises');
  await press(superset.ungroup);
  await waitFor(() => expect(screen.queryByText(superset.two)).toBeNull());
  const [saved] = await workoutsRepo.finished();
  expect(saved?.exercises.map(({ sets }) => sets)).toEqual([
    [{ reps: 10 }, { reps: 8 }],
    [{ reps: 10 }, { reps: 8 }],
  ]);
});
