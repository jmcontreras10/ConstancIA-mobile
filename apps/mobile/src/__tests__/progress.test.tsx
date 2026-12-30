import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { addDays, formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { getDatabase } from '@/shared/repositories/database';
import { measurementsRepo } from '@/shared/repositories/measurementsRepo';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';

jest.mock('expo-file-system');
const { files } = jest.requireMock<{ files: Set<string> }>('expo-file-system');
const { log, measurements, navigation, photos, progress, summary, tabs } = resources.en.translation;
const today = toLocalDay(new Date());
const date = (day: string) => formatLocalDay(day, 'en');

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const choose = async (name: string) => fireEvent.press(await screen.findByRole('radio', { name }));

const expectCard = (name: string, text: string) =>
  waitFor(() =>
    expect(screen.getByRole('button', { name }).props.accessibilityValue).toMatchObject({ text }),
  );

/** Taps a chart far to the right, where its last entry is. */
async function tapEnd(name: string) {
  const chart = await screen.findByLabelText(name);
  await fireEvent.press(chart, { nativeEvent: { locationX: 10000 } });
}
const expectChart = (name: string, text: string) =>
  waitFor(() =>
    expect(screen.getByLabelText(name).props.accessibilityValue).toMatchObject({ text }),
  );

const kg = (day: string, value: number) =>
  dailyLogsRepo.update(day, { weight: { value, unit: 'kg' } });
const full = {
  weight: { value: 75, unit: 'kg' as const },
  sleepMinutes: 440,
  nutrition: { kcal: 2000, proteinG: 120 },
  steps: 8000,
};

beforeEach(async () => {
  files.clear();
  await (
    await getDatabase()
  ).execAsync(
    'DELETE FROM profile; DELETE FROM dailyLogs; DELETE FROM measurements; DELETE FROM photos; DELETE FROM plans',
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
  await profileRepo.update({ measurements: ['biceps', 'waist'] });
});

test('without data, each card says what to log', async () => {
  await open('/progress');
  await expectCard(log.weight.name, progress.toLog.weight);
  await expectCard(summary.kcal, progress.toLog.kcal);
  await expectCard(log.sleep.name, progress.toLog.sleepMinutes);
  await expectCard(measurements.name, progress.toLog.measurements);
  await expectCard(photos.name, progress.toLog.photos);
  await expectCard(progress.consistency, progress.toLog.consistency);
  await press(log.steps.name);
  await screen.findByText(`${progress.empty} ${progress.toLog.steps}`);
});

test('the curve ends at 75 kg, and lb only changes what is shown', async () => {
  await kg(addDays(today, -2), 74);
  await kg(addDays(today, -1), 76);
  await kg(today, 75);
  await open('/progress');
  await expectCard(log.weight.name, '75 kg');
  await press(log.weight.name);
  await tapEnd(log.weight.name);
  await expectChart(log.weight.name, `75 kg, 7-day average: 75 kg, ${date(today)}`);

  await choose('lb');
  await expectChart(log.weight.name, `165.3 lb, 7-day average: 165.3 lb, ${date(today)}`);
  expect((await dailyLogsRepo.get(today))?.weight).toEqual({ value: 75, unit: 'kg' });
  expect((await profileRepo.get())?.preferredUnits.weight).toBe('kg');
});

test('what is saved in Home, or corrected on a past day, reaches the cards', async () => {
  await dailyLogsRepo.update(addDays(today, -3), { steps: 4000 });
  await open('/');
  await screen.findByRole('header', { name: tabs.home });
  await press(log.steps.name);
  await fireEvent.changeText(await screen.findByLabelText(log.fields.steps), '6000');
  await press(log.save);
  await fireEvent.press(await screen.findByRole('tab', { name: tabs.progress }));
  await expectCard(log.steps.name, '5,000');

  await act(async () => {
    await dailyLogsRepo.update(addDays(today, -3), { steps: 8000 });
  });
  await expectCard(log.steps.name, '7,000');
});

test('in a year, each bar is a week', async () => {
  await dailyLogsRepo.update(today, { sleepMinutes: 420 });
  await dailyLogsRepo.update(addDays(today, -6), { sleepMinutes: 480 });
  await open('/progress/sleepMinutes');
  await tapEnd(log.sleep.name);
  await expectChart(log.sleep.name, `7 h, ${date(today)}`);
  await choose(summary.year);
  await screen.findByText(progress.weekly);
  await tapEnd(log.sleep.name);
  await waitFor(() =>
    expect(screen.getByLabelText(log.sleep.name).props.accessibilityValue.text).toMatch(
      /^7 h 30 min, /,
    ),
  );
});

test('33 in of waist are 83.8 cm, and each side has its own value', async () => {
  await measurementsRepo.update(today, [
    { type: 'waist', size: { value: 33, unit: 'in' } },
    { type: 'biceps', side: 'right', size: { value: 35, unit: 'cm' } },
    { type: 'biceps', side: 'left', size: { value: 34.5, unit: 'cm' } },
  ]);
  await open('/progress/measurements');
  await tapEnd(measurements.types.biceps);
  await expectChart(measurements.types.biceps, `Right 35 cm · Left 34.5 cm, ${date(today)}`);
  await choose(measurements.types.waist);
  await tapEnd(measurements.types.waist);
  await expectChart(measurements.types.waist, `83.8 cm, ${date(today)}`);
});

test('comparing starts with the oldest and the newest photo, and each one can change', async () => {
  const days = [addDays(today, -60), addDays(today, -30), today];
  for (const day of days) {
    const uri = `file:///cache/${day}.jpg`;
    files.add(uri);
    await photosRepo.save(day, 'side', uri);
  }
  await open('/progress');
  await expectCard(photos.name, '3 photos');
  await press(photos.name);
  await press(progress.compare);
  await screen.findByLabelText(`${progress.before}, ${date(days[0])}`);
  await screen.findByLabelText(`${progress.after}, ${date(days[2])}`);
  await press(`${progress.after}: ${progress.previousPhoto}`);
  await screen.findByLabelText(`${progress.after}, ${date(days[1])}`);
  await choose(photos.poses.front);
  await screen.findByText(progress.compareNeeds);

  await press(navigation.back);
  expect(await screen.findAllByRole('button', { name: 'Photo: Side' })).toHaveLength(3);
});

test('the calendar marks only the complete days', async () => {
  await dailyLogsRepo.update(addDays(today, -1), { steps: 100 });
  await dailyLogsRepo.update(today, full);
  await open('/progress');
  await expectCard(progress.consistency, '1 day · 50%');
  await press(progress.consistency);
  await screen.findByLabelText(`${date(today)}, ${progress.dayComplete}`);
  expect(screen.getByRole('button', { name: progress.nextMonth })).toBeDisabled();
});
