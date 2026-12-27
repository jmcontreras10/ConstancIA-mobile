import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { addDays, formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import type { WorkoutSet } from '@/shared/types/workout';

const { exercises, history, progress, summary, tabs } = resources.en.translation;
const today = toLocalDay(new Date());
const yesterday = addDays(today, -1);
const date = (day: string) => formatLocalDay(day, 'en');

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const choose = async (name: string) => fireEvent.press(await screen.findByRole('radio', { name }));

const expectCard = (name: string, text: string) =>
  waitFor(() =>
    expect(screen.getByRole('button', { name }).props.accessibilityValue).toMatchObject({ text }),
  );

/** Taps a chart far to the right, where its last workout is. */
async function tapEnd(name: string) {
  const chart = await screen.findByLabelText(name);
  await fireEvent.press(chart, { nativeEvent: { locationX: 10000 } });
}
const expectChart = (name: string, text: string) =>
  waitFor(() =>
    expect(screen.getByLabelText(name).props.accessibilityValue).toMatchObject({ text }),
  );

const kg = (value: number) => ({ value, unit: 'kg' as const });
const lb = (value: number) => ({ value, unit: 'lb' as const });
const plan = { planId: 'a-plan', sessionId: 'a-session' };

/** Saves a finished workout with one exercise. */
async function done(day: string, exerciseId: string, sets: WorkoutSet[], session?: typeof plan) {
  await workoutsRepo.start(day, undefined, session);
  await workoutsRepo.change((workout) => ({
    ...workout,
    status: 'finished',
    exercises: [{ exerciseId, perSide: false, sets }],
  }));
}

async function openTraining() {
  await open('/progress');
  await choose(progress.training);
}

beforeEach(async () => {
  await (
    await getDatabase()
  ).execAsync('DELETE FROM profile; DELETE FROM workouts; DELETE FROM plans');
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

test('without workouts, each card says what to do, and the whale is at zero', async () => {
  await openTraining();
  await expectCard(progress.whale, '0 of 30,000 kg');
  await expectCard(progress.exercise, progress.toLog.exercise);
  await expectCard(progress.records, progress.toLog.records);
  await expectCard(progress.workouts, progress.toLog.workouts);
  await expectCard(history.title, history.empty);
  await press(progress.load);
  await screen.findByText(`${progress.empty} ${progress.toLog.load}`);
});

test('the cards add up planned and free workouts', async () => {
  await done(yesterday, 'squat', Array(3).fill({ reps: 10, weight: kg(60) }), plan);
  await done(today, 'squat', [{ reps: 10, weight: kg(65) }]);
  await openTraining();
  await expectCard(progress.exercise, 'Squat 65 kg');
  await expectCard(progress.records, '1 exercise');
  await expectCard(progress.load, '2,450 kg');
  await expectCard(progress.workouts, '2');
  await expectCard(history.title, '2 workouts');
});

test('a record of a free workout beats the plan, and 120 lb are less than 55 kg', async () => {
  await done(addDays(today, -2), 'squat', [{ reps: 8, weight: kg(50) }], plan);
  await done(yesterday, 'squat', [{ reps: 5, weight: kg(55) }]);
  await done(today, 'squat', [{ reps: 5, weight: lb(120) }], plan);
  await open('/progress/records');
  await expectCard('Squat', `55 kg × 5, ${date(yesterday)}`);
  await choose('lb');
  await expectCard('Squat', `121.3 lb × 5, ${date(yesterday)}`);

  await press('Squat');
  await tapEnd('Squat');
  await expectChart('Squat', `54.4 kg × 5, ${date(today)}`);
  await choose('lb');
  await expectChart('Squat', `120 lb × 5, ${date(today)}`);
  expect((await profileRepo.get())?.preferredUnits.weight).toBe('kg');
});

test('the picker lists only what was done, and a plank shows its time', async () => {
  await done(yesterday, 'plank', [{ seconds: 45, weight: kg(10) }, { seconds: 90 }]);
  await done(today, 'squat', [{ reps: 5, weight: kg(60) }]);
  await open('/progress/exercise');
  await expectCard(progress.chooseExercise, 'Squat');
  await press(progress.chooseExercise);
  await screen.findByRole('button', { name: 'Plank' });
  expect(screen.queryByRole('button', { name: 'Bench press' })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText(exercises.search), 'bench');
  await screen.findByText(exercises.noResults);
  await fireEvent.changeText(screen.getByLabelText(exercises.search), 'plank');
  await press('Plank');

  await expectCard(progress.chooseExercise, 'Plank');
  await tapEnd('Plank');
  await expectChart('Plank', `1 min 30 s, ${date(yesterday)}`);
  // A time has no unit to change.
  expect(screen.queryByRole('radio', { name: 'lb' })).toBeNull();
});

test('the load has its own unit, and in a week each bar is a day', async () => {
  await done(today, 'squat', Array(3).fill({ reps: 10, weight: kg(60) }));
  await open('/progress/load');
  await choose(summary.week);
  await tapEnd(progress.load);
  await expectChart(progress.load, `1,800 kg, ${date(today)}`);
  await choose('lb');
  await expectChart(progress.load, `3,968 lb, ${date(today)}`);
});

test('past 30,000 kg the card says it, and the next whale starts', async () => {
  await done(today, 'squat', [{ reps: 350, weight: kg(100) }]);
  await openTraining();
  await expectCard(progress.whale, 'You lifted a whale!, 5,000 of 30,000 kg for the next one');
  await press(progress.whale);
  await choose('lb');
  await screen.findByText('11,023 of 66,139 lb for the next one');
});

test('the history goes back to Progress', async () => {
  await done(today, 'squat', [{ reps: 5, weight: kg(60) }]);
  await openTraining();
  await press(history.title);
  await screen.findByRole('button', { name: 'Squat' });
  await press(tabs.progress);
  await screen.findByRole('radio', { name: progress.training, checked: true });
});
