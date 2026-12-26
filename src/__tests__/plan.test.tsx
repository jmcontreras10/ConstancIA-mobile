import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import { addDays, formatLocalDay, fromLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import type { PlanDraft } from '@/shared/types/plan';

jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: (props: object) => <View testID="date-picker" {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const { date, exercises, plan, train, workout } = resources.en.translation;
const today = toLocalDay(new Date());

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const choose = async (role: 'radio' | 'checkbox', name: string) =>
  fireEvent.press(await screen.findByRole(role, { name }));
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
const header = (name: string) => screen.findByRole('header', { name });

let alert: jest.SpyInstance;
const message = () => alert.mock.lastCall?.[1] as string;
const answer = async (text: string) => {
  const buttons = alert.mock.lastCall?.[2] as AlertButton[];
  await act(async () => buttons.find((each) => each.text === text)?.onPress?.());
};

async function chooseDate(label: string, day: string) {
  await press(label);
  await fireEvent(await screen.findByTestId('date-picker'), 'valueChange', {}, fromLocalDay(day));
  await press(date.done);
}

async function saveDraft(changes: Partial<PlanDraft> = {}) {
  const id = await plansRepo.draft();
  await plansRepo.changeNext(id, (draft) => ({
    ...(draft as PlanDraft),
    name: 'Strength',
    estimatedEndDate: addDays(today, 30),
    sessions: [
      {
        _id: '5b1c2f0e-6c0b-4c39-9c83-0d8f2b1f7a11',
        name: 'Push',
        exercises: [{ exerciseId: 'squat', method: 'classic', sets: 4, reps: 10 }],
      },
    ],
    ...changes,
  }));
  return id;
}

beforeEach(async () => {
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await (
    await getDatabase()
  ).execAsync('DELETE FROM profile; DELETE FROM exercises; DELETE FROM plans');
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

test('creates a plan with two sessions and the three methods, and starts it', async () => {
  await open('/plan');
  await press(plan.create);
  await type(plan.name, 'Strength');
  await chooseDate(plan.estimatedEnd, addDays(today, 30));

  await press(plan.addSession);
  await type(plan.sessionName, 'Push');
  await press(workout.add);
  await type(exercises.search, 'bench press');
  await press('Bench press');
  await type(plan.sets, '4');
  await type(plan.reps, '8');
  await type(plan.upTo, '12');
  await press(plan.addTo);
  await header('Push');
  expect(await screen.findByText('4 × 8–12 reps')).toBeOnTheScreen();

  await press(workout.add);
  await type(exercises.search, 'squat');
  await press('Squat');
  await choose('radio', plan.methods.custom);
  await type('Set 1: reps', '12');
  await type('Set 2: reps', '8');
  await choose('checkbox', 'Set 2: drop');
  await press('Remove set 3');
  await press(plan.addTo);
  expect(await screen.findByText('12 + drop 8 reps')).toBeOnTheScreen();

  await press(workout.add);
  await type(exercises.search, 'plank');
  await press('Plank');
  // A timed exercise asks for a duration, not for reps.
  expect(screen.queryByLabelText(plan.reps)).toBeNull();
  await type(plan.sets, '3');
  await type(workout.seconds, '45');
  await press(plan.addTo);
  expect(await screen.findByText('3 × 45 s')).toBeOnTheScreen();

  // The same exercise can be in another session.
  await press(plan.sessionDone);
  await press(plan.addSession);
  await type(plan.sessionName, 'Legs');
  await press(workout.add);
  await type(exercises.search, 'squat');
  await press('Squat');
  await type(plan.sets, '5');
  await type(plan.reps, '5');
  await press(plan.addTo);
  await screen.findByText('5 × 5 reps');
  await press(plan.sessionDone);

  await press(plan.startPlan);
  expect(message()).toContain('2 sessions and 4 exercises');
  expect(message()).toContain(plan.lockNow);
  await answer(plan.startPlan);

  // Once active it can only be read.
  await header('Strength');
  expect(screen.getByText(plan.status.active)).toBeOnTheScreen();
  expect(screen.getByText('12 + drop 8 reps')).toBeOnTheScreen();
  expect(screen.getAllByRole('button')).toHaveLength(1);

  await press(plan.plans);
  expect(await screen.findByRole('button', { name: 'Strength' })).toBeOnTheScreen();
});

test('says what is missing, and rejects an end date before the start', async () => {
  await open('/plan');
  await press(plan.create);
  await press(plan.startPlan);
  expect(message()).toContain(plan.missing.name);
  expect(message()).toContain(plan.missing.sessions);

  await chooseDate(plan.estimatedEnd, addDays(today, -1));
  expect(await screen.findByText(plan.missing.dates)).toBeOnTheScreen();
  await press(plan.startPlan);
  expect(message()).toContain(plan.missing.dates);
  expect(await plansRepo.all()).toMatchObject([{ status: 'draft' }]);
});

test('continues a draft, and changes or removes what it has', async () => {
  await saveDraft();
  await open('/plan');
  expect(screen.queryByRole('button', { name: plan.create })).toBeNull();
  await press('Strength');
  await press('Push');

  await press('Squat');
  expect(await screen.findByLabelText(plan.sets)).toHaveDisplayValue('4');
  await type(plan.sets, '');
  await press(plan.saveExercise);
  expect(screen.getByText('Enter the sets, from 1 to 50.')).toBeOnTheScreen();
  await type(plan.sets, '6');
  await press(plan.saveExercise);
  await screen.findByText('6 × 10 reps');

  await press('Remove Squat');
  await answer(workout.remove);
  expect(screen.queryByText('6 × 10 reps')).toBeNull();

  await press(plan.sessionDone);
  await press('Remove Push');
  await answer(workout.remove);
  expect(await screen.findByText(plan.noSessions)).toBeOnTheScreen();

  await press(plan.discard);
  await answer(plan.discard);
  expect(await screen.findByRole('button', { name: plan.create })).toBeOnTheScreen();
  expect(await plansRepo.all()).toEqual([]);
});

test('an exercise created for one session is available in another', async () => {
  await saveDraft();
  await open('/plan');
  await press('Strength');
  await press('Push');
  await press(workout.add);
  await type(exercises.search, 'Sled push');
  await press('Create “Sled push”');
  await press(exercises.save);
  await press('Sled push');
  await type(plan.sets, '3');
  await type(plan.reps, '10');
  await press(plan.addTo);
  await screen.findByText('3 × 10 reps');

  await press(plan.backToPlan);
  await press(plan.addSession);
  await press(workout.add);
  await type(exercises.search, 'sled');
  expect(await screen.findByRole('button', { name: 'Sled push' })).toBeOnTheScreen();
});

test('a future plan is scheduled, and goes back to being a draft', async () => {
  await saveDraft({ startDate: addDays(today, 3) });
  await open('/plan');
  await press('Strength');
  await press(plan.startPlan);
  expect(message()).toContain(
    plan.lockLater.replace('{{date}}', formatLocalDay(addDays(today, 3), 'en')),
  );
  await answer(plan.startPlan);
  expect(await screen.findByText(plan.status.scheduled)).toBeOnTheScreen();

  await press(plan.backToDraft);
  expect(await header(plan.new)).toBeOnTheScreen();
  expect(await plansRepo.all()).toMatchObject([{ status: 'draft', name: 'Strength' }]);
});

test('a scheduled plan is active when the app opens on its day', async () => {
  const id = await saveDraft();
  await plansRepo.changeNext(
    id,
    (draft) =>
      ({
        ...(draft as PlanDraft),
        status: 'scheduled',
        startDate: today,
        endDate: null,
      }) as never,
  );
  await open('/plan');
  await screen.findByRole('button', { name: 'Strength' });
  expect(await screen.findByText(plan.status.active)).toBeOnTheScreen();
});

async function saveActive(startDate: string) {
  const id = await saveDraft({ name: 'Current' });
  await plansRepo.changeNext(
    id,
    (draft) => ({ ...(draft as PlanDraft), status: 'active', startDate, endDate: null }) as never,
  );
  return id;
}

test('a plan that overlaps the active one can make it finish earlier', async () => {
  const active = await saveActive(addDays(today, -10));
  await saveDraft({ name: 'Next', startDate: addDays(today, 5) });
  const finish = plan.finishCurrent.replace('{{date}}', formatLocalDay(addDays(today, 4), 'en'));
  await open('/plan');
  await press('Next');
  await press(plan.startPlan);
  expect(alert.mock.lastCall?.[0]).toBe(plan.overlapTitle);

  // Nothing changes until the last message is confirmed.
  await answer(finish);
  expect(message()).toContain('Current will be Finished');
  await answer(plan.goBack);
  expect(await plansRepo.all()).toMatchObject([{ status: 'active' }, { status: 'draft' }]);

  await press(plan.startPlan);
  await answer(finish);
  await answer(plan.startPlan);
  await screen.findByText(plan.status.scheduled);
  expect(await plansRepo.get(active)).toMatchObject({ status: 'active', endDate: null });
  await press(plan.plans);
  const ends = `${plan.ended}: ${formatLocalDay(addDays(today, 4), 'en')}`;
  expect(await screen.findByText(ends)).toBeOnTheScreen();
});

test('a plan that starts today can cancel the active one', async () => {
  const active = await saveActive(today);
  await saveDraft({ name: 'Next' });
  await open('/plan');
  await press('Next');
  await press(plan.startPlan);
  // The current one started today too, so it cannot have finished yesterday.
  const buttons = alert.mock.lastCall?.[2] as AlertButton[];
  expect(buttons.map(({ text }) => text)).toEqual([plan.cancelCurrent, plan.goBack]);
  await answer(plan.cancelCurrent);
  expect(message()).toContain('Current will be canceled today');
  await answer(plan.startPlan);
  await screen.findByText(plan.status.active);
  expect(await plansRepo.get(active)).toMatchObject({ status: 'canceled', endDate: today });
});

test('nothing opens an editor for an active plan', async () => {
  const active = await saveActive(today);
  await open(`/plans/${active}/session?session=5b1c2f0e-6c0b-4c39-9c83-0d8f2b1f7a11`);
  await header('Current');
  expect(screen.queryByLabelText(plan.sessionName)).toBeNull();
  expect(screen.queryByText(train.cancel)).toBeNull();
});
