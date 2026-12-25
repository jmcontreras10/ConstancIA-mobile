import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert, AppState, StyleSheet } from 'react-native';

import { i18n, resources } from '@/shared/i18n';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { getDatabase } from '@/shared/repositories/database';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { colors } from '@/shared/theme/theme';

jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: (props: object) => <View testID="date-picker" {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const { log, summary, date, tabs, errors } = resources.en.translation;

const monday = '2026-11-30';
const wednesday = '2026-12-02';
const thursday = '2026-12-03';

const button = (name: string) => screen.getByRole('button', { name });
const row = (item: 'weight' | 'sleep' | 'nutrition' | 'steps') =>
  screen.findByRole('button', { name: log[item].name });
const field = (name: string) => screen.findByLabelText(name);

async function expectRow(item: Parameters<typeof row>[0], text: string, color: string) {
  // Only inside the row: the summary can show the same value.
  const status = await within(await row(item)).findByText(text);
  expect(StyleSheet.flatten(status.props.style).color).toBe(color);
}
const expectGreen = (item: Parameters<typeof row>[0], text: string) =>
  expectRow(item, text, colors.light.success);
const expectGray = (item: Parameters<typeof row>[0]) =>
  expectRow(item, log[item].time, colors.light.textMuted);

async function save() {
  await fireEvent.press(button(log.save));
  await screen.findByRole('header', { name: tabs.home });
}

async function chooseDay(day: Date) {
  await fireEvent.press(button(log.date));
  await fireEvent(screen.getByTestId('date-picker'), 'valueChange', {}, day);
  await fireEvent.press(button(date.done));
}

/** Only the clock is fake, so everything else keeps running. */
function setClock(now: Date) {
  jest.setSystemTime(now);
}

let listen: jest.SpyInstance;
let alert: jest.SpyInstance;

/** What happens at midnight, when the app looks at the clock again. */
async function clockMovesTo(now: Date) {
  setClock(now);
  await act(async () => {
    for (const [, onChange] of listen.mock.calls) onChange('active');
  });
}

async function openHome() {
  await renderRouter('./src/app');
  await screen.findByRole('header', { name: tabs.home });
  await row('weight');
}

beforeEach(async () => {
  jest.useFakeTimers({
    now: new Date(2026, 11, 3, 20, 0),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'performance',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  });
  listen = jest.spyOn(AppState, 'addEventListener');
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await i18n.changeLanguage('en');
  await (await getDatabase()).execAsync('DELETE FROM profile; DELETE FROM dailyLogs');
  await profileRepo.create({
    name: 'Alex',
    dateOfBirth: '1990-05-21',
    height: { value: 70, unit: 'in' },
    language: 'en',
    preferredUnits: { weight: 'kg', length: 'in' },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('all four rows start gray, and each one turns green with its value', async () => {
  await openHome();
  for (const item of ['weight', 'sleep', 'nutrition', 'steps'] as const) await expectGray(item);

  await fireEvent.press(await row('weight'));
  await fireEvent.changeText(await field(log.fields.weight), '74,5');
  await save();
  await expectGreen('weight', '74.5 kg');
  await expectGray('steps');

  await fireEvent.press(await row('sleep'));
  await fireEvent.changeText(await field(log.fields.hours), '7');
  await fireEvent.changeText(await field(log.fields.minutes), '20');
  await save();
  await expectGreen('sleep', '7 h 20 min');

  await fireEvent.press(await row('steps'));
  await fireEvent.changeText(await field(log.fields.steps), '9500');
  await save();
  await expectGreen('steps', '9,500');

  expect(await dailyLogsRepo.get(thursday)).toEqual({
    _id: expect.any(String),
    date: thursday,
    weight: { value: 74.5, unit: 'kg' },
    sleepMinutes: 440,
    steps: 9500,
  });
  expect(alert).not.toHaveBeenCalled();
});

test('nutrition stays gray with one value, and the other can be added later', async () => {
  await openHome();
  await fireEvent.press(await row('nutrition'));
  await fireEvent.changeText(await field(log.fields.kcal), '2300');
  await save();
  await expectRow('nutrition', '2,300 kcal', colors.light.textMuted);
  expect(screen.getByText(log.nutrition.proteinMissing)).toBeOnTheScreen();

  await fireEvent.press(await row('nutrition'));
  expect((await field(log.fields.kcal)).props.value).toBe('2300');
  await fireEvent.changeText(await field(log.fields.proteinG), '145');
  await save();
  await expectGreen('nutrition', '2,300 kcal · 145 g');
});

test('165 lb is saved and opened as 165 lb, and the next weight starts in lb', async () => {
  await openHome();
  await fireEvent.press(await row('weight'));
  await fireEvent.changeText(await field(log.fields.weight), '165');
  await fireEvent.press(screen.getByRole('radio', { name: 'lb' }));
  await save();
  await expectGreen('weight', '165 lb');
  expect((await dailyLogsRepo.get(thursday))?.weight).toEqual({ value: 165, unit: 'lb' });

  await fireEvent.press(await row('weight'));
  expect((await field(log.fields.weight)).props.value).toBe('165');
  expect(screen.getByRole('radio', { name: 'lb' })).toBeChecked();

  await fireEvent.press(button(log.yesterday));
  await waitFor(() => expect(screen.getByLabelText(log.fields.weight).props.value).toBe(''));
  expect(screen.getByRole('radio', { name: 'lb' })).toBeChecked();
});

test('switching the preferred unit and back changes no saved entry', async () => {
  await dailyLogsRepo.update(thursday, { weight: { value: 165, unit: 'lb' } });
  const before = await dailyLogsRepo.get(thursday);
  await openHome();

  for (const weight of ['lb', 'kg'] as const) {
    await act(() => profileRepo.update({ preferredUnits: { weight, length: 'in' } }));
    await expectGreen('weight', '165 lb');
    expect(await dailyLogsRepo.get(thursday)).toEqual(before);
  }
});

test('a wrong weight of Monday can be seen and corrected on Thursday', async () => {
  await dailyLogsRepo.update(monday, { weight: { value: 47.5, unit: 'kg' }, steps: 100 });
  await openHome();
  await fireEvent.press(await row('weight'));
  await chooseDay(new Date(2026, 10, 30));
  await screen.findByDisplayValue('47.5');

  await fireEvent.changeText(await field(log.fields.weight), '74.5');
  await save();

  expect(alert).toHaveBeenCalledWith(log.weight.name, 'Saved for November 30, 2026.');
  expect(await dailyLogsRepo.get(monday)).toMatchObject({
    weight: { value: 74.5, unit: 'kg' },
    steps: 100,
  });
  await expectGray('weight');
});

test('clearing the value removes the entry, and the row goes back to gray', async () => {
  await dailyLogsRepo.update(thursday, { steps: 9500, sleepMinutes: 440 });
  await openHome();
  await expectGreen('steps', '9,500');

  await fireEvent.press(await row('steps'));
  await fireEvent.changeText(await field(log.fields.steps), '');
  expect(screen.getByText(log.removeHint)).toBeOnTheScreen();
  await save();

  await expectGray('steps');
  await expectGreen('sleep', '7 h 20 min');
});

test('says what is wrong, and saves nothing', async () => {
  await openHome();
  await fireEvent.press(await row('weight'));
  await field(log.fields.weight);
  await fireEvent.press(button(log.save));
  expect(screen.getByText(log.errors.empty)).toBeOnTheScreen();

  await fireEvent.changeText(await field(log.fields.weight), '745');
  await fireEvent.press(button(log.save));
  expect(screen.getByText('Enter a weight from 20 to 400 kg.')).toBeOnTheScreen();
  expect(await dailyLogsRepo.get(thursday)).toBeNull();
});

test('if saving fails, the form says so and keeps what was typed', async () => {
  jest.spyOn(dailyLogsRepo, 'update').mockRejectedValueOnce(new Error('Disk full'));
  await openHome();
  await fireEvent.press(await row('steps'));
  await fireEvent.changeText(await field(log.fields.steps), '9500');
  await fireEvent.press(button(log.save));

  await waitFor(() => expect(alert).toHaveBeenCalledWith(errors.saveTitle, errors.saveMessage));
  expect((await field(log.fields.steps)).props.value).toBe('9500');
});

test('a new day turns every row gray and keeps the day before', async () => {
  await dailyLogsRepo.update(thursday, {
    weight: { value: 74.5, unit: 'kg' },
    sleepMinutes: 440,
    nutrition: { kcal: 2300, proteinG: 145 },
    steps: 9500,
  });
  const before = await dailyLogsRepo.get(thursday);
  await openHome();
  await expectGreen('steps', '9,500');

  await clockMovesTo(new Date(2026, 11, 4, 0, 0, 1));

  await screen.findByText('December 4, 2026');
  for (const item of ['weight', 'sleep', 'nutrition', 'steps'] as const) await expectGray(item);
  expect(await dailyLogsRepo.get(thursday)).toEqual(before);
});

test('at 12:10 a.m., the steps of yesterday do not change the row of today', async () => {
  setClock(new Date(2026, 11, 3, 0, 10));
  await openHome();
  await fireEvent.press(await row('steps'));
  await fireEvent.press(button(log.yesterday));
  await fireEvent.changeText(await field(log.fields.steps), '8000');
  await save();

  expect(alert).toHaveBeenCalledWith(log.steps.name, 'Saved for December 2, 2026.');
  expect((await dailyLogsRepo.get(wednesday))?.steps).toBe(8000);
  expect(await dailyLogsRepo.get(thursday)).toBeNull();
  await expectGray('steps');
});

test('a form opened at 11:58 p.m. and saved at 12:01 a.m. keeps its day', async () => {
  setClock(new Date(2026, 11, 3, 23, 58));
  await openHome();
  await fireEvent.press(await row('steps'));
  await fireEvent.changeText(await field(log.fields.steps), '9500');

  await clockMovesTo(new Date(2026, 11, 4, 0, 1));
  expect((await field(log.fields.steps)).props.value).toBe('9500');
  await save();

  expect((await dailyLogsRepo.get(thursday))?.steps).toBe(9500);
  expect(await dailyLogsRepo.get('2026-12-04')).toBeNull();
  await expectGray('steps');
});

describe('summary', () => {
  test('averages only the logged days, and changes with the period', async () => {
    await dailyLogsRepo.update('2026-12-01', { nutrition: { proteinG: 120 } });
    await dailyLogsRepo.update('2026-11-27', { nutrition: { proteinG: 140 }, steps: 9000 });
    await dailyLogsRepo.update('2026-11-26', { nutrition: { proteinG: 400 }, steps: 1000 });
    await openHome();

    expect(await screen.findByText('130 g')).toBeOnTheScreen();
    expect(screen.getByText('9,000')).toBeOnTheScreen();
    // Weight, calories and sleep.
    expect(screen.getAllByText(summary.noData)).toHaveLength(3);

    await fireEvent.press(screen.getByRole('radio', { name: summary.month }));

    expect(await screen.findByText('220 g')).toBeOnTheScreen();
    expect(screen.getByText('5,000')).toBeOnTheScreen();
  });

  test('the weight is in the preferred unit, with a trend from the first one', async () => {
    await dailyLogsRepo.update('2026-12-02', { weight: { value: 74, unit: 'kg' } });
    await openHome();
    expect(await screen.findByText('0 kg per week')).toBeOnTheScreen();

    await act(() => dailyLogsRepo.update(thursday, { weight: { value: 165, unit: 'lb' } }));

    expect(await screen.findByText('74.4 kg')).toBeOnTheScreen();
    expect(screen.getByText('74 to 74.8 kg')).toBeOnTheScreen();
    expect(screen.getByText('+5.9 kg per week')).toBeOnTheScreen();

    await act(() => profileRepo.update({ preferredUnits: { weight: 'lb', length: 'in' } }));

    expect(await screen.findByText('163.1 to 165 lb')).toBeOnTheScreen();
  });

  test('saving or correcting an entry updates it', async () => {
    await openHome();
    await fireEvent.press(await row('sleep'));
    await fireEvent.changeText(await field(log.fields.hours), '8');
    await save();

    // Once in the checklist and once in the summary.
    await waitFor(() => expect(screen.getAllByText('8 h 0 min')).toHaveLength(2));
  });
});
