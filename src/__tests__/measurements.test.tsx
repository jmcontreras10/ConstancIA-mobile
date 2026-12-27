import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Alert, StyleSheet } from 'react-native';

import { addDays, formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { measurementsRepo } from '@/shared/repositories/measurementsRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { colors } from '@/shared/theme/theme';
import type { MeasurementType } from '@/shared/types/measurement';

const { log, measurements, photos, tabs } = resources.en.translation;
const { types, sides } = measurements;
const today = toLocalDay(new Date());

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const header = (name: string) => screen.findByRole('header', { name });
const box = (name: string) => screen.findByLabelText(name);
const type = async (name: string, text: string) => fireEvent.changeText(await box(name), text);
const right = `${types.calf}: ${sides.right}`;
const left = `${types.calf}: ${sides.left}`;

const toggle = async (name: string) =>
  fireEvent.press(await screen.findByRole('checkbox', { name }));
const choose = (chosen: MeasurementType[]) => profileRepo.update({ measurements: chosen });

async function expectRow(text: string, color: string) {
  await header(tabs.home);
  const row = await screen.findByRole('button', { name: measurements.name });
  const status = await within(row).findByText(text);
  expect(StyleSheet.flatten(status.props.style).color).toBe(color);
}

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM profile; DELETE FROM measurements');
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

test('asks what to measure the first time, and the row turns green with those', async () => {
  await open('/');
  await expectRow(measurements.pending, colors.light.textMuted);
  await press(measurements.name);

  await header(measurements.choose);
  for (const name of [types.biceps, types.chest, types.waist, types.thigh, types.calf]) {
    expect(await screen.findByRole('checkbox', { name })).toBeChecked();
  }
  expect(screen.getByRole('checkbox', { name: types.neck })).not.toBeChecked();
  for (const name of [types.biceps, types.chest, types.thigh]) await toggle(name);
  await press(measurements.continue);

  // Only those two, and the calf with both sides.
  await header(measurements.name);
  expect((await profileRepo.get())?.measurements).toEqual(['waist', 'calf']);
  expect(await box(right)).toBeOnTheScreen();
  expect(screen.getByLabelText(left)).toBeOnTheScreen();
  expect(screen.queryByText(types.biceps)).toBeNull();

  await press(log.save);
  expect(await screen.findByText(measurements.empty)).toBeOnTheScreen();
  await type(types.waist, '33');
  await fireEvent.press(screen.getAllByRole('radio', { name: 'in' })[0]!);
  await press(log.save);
  await expectRow('1 of 2', colors.light.textMuted);
  expect((await measurementsRepo.get(today))?.values).toEqual([
    { type: 'waist', size: { value: 33, unit: 'in' } },
  ]);

  await press(measurements.name);
  expect(await box(types.waist)).toHaveDisplayValue('33');
  expect(screen.getAllByRole('radio', { name: 'in' })[0]).toBeChecked();
  // One side is enough.
  await type(left, '38.5');
  await press(log.save);
  await expectRow('2 of 2', colors.light.success);
});

test('turning one off and on again brings back its values', async () => {
  await choose(['waist', 'calf']);
  await measurementsRepo.update(today, [
    { type: 'waist', size: { value: 84, unit: 'cm' } },
    { type: 'calf', side: 'right', size: { value: 38, unit: 'cm' } },
  ]);
  await open('/measurements');
  await press(measurements.change);
  await toggle(types.calf);
  await press(log.save);
  await waitFor(() => expect(screen.queryByLabelText(right)).toBeNull());
  // Saving without it does not touch it.
  await type(types.waist, '83');
  await press(log.save);
  await expectRow('1 of 1', colors.light.success);
  expect((await measurementsRepo.get(today))?.values).toContainEqual({
    type: 'waist',
    size: { value: 83, unit: 'cm' },
  });

  await screen.unmount();
  await open('/measurements/choose');
  await toggle(types.calf);
  await press(log.save);
  await expectRow('2 of 2', colors.light.success);
  await screen.unmount();
  await open('/measurements');
  expect(await box(right)).toHaveDisplayValue('38');
});

test('the row is hidden with nothing chosen, and Profile brings it back', async () => {
  await choose([]);
  await open('/');
  await header(tabs.home);
  await screen.findByRole('button', { name: log.weight.name });
  await screen.findByRole('button', { name: photos.name });
  expect(screen.queryByRole('button', { name: measurements.name })).toBeNull();

  await screen.unmount();
  await open('/profile');
  await press(measurements.choose);
  await toggle(types.neck);
  await press(log.save);
  await header(tabs.profile);
  expect((await profileRepo.get())?.measurements).toEqual(['neck']);
});

test('says what is wrong, and an earlier day is saved apart from today', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await choose(['waist']);
  await open('/measurements');
  await press(log.yesterday);
  await type(types.waist, '840');
  await press(log.save);
  expect(await screen.findByText('Enter a number from 10 to 250 cm.')).toBeOnTheScreen();
  expect(screen.getByText(measurements.check)).toBeOnTheScreen();
  await type(types.waist, '84');
  await press(log.save);

  const yesterday = addDays(today, -1);
  await waitFor(() =>
    expect(alert).toHaveBeenCalledWith(
      measurements.name,
      `Saved for ${formatLocalDay(yesterday, 'en')}.`,
    ),
  );
  expect(await measurementsRepo.get(today)).toBeNull();
  expect((await measurementsRepo.get(yesterday))?.values).toHaveLength(1);
  alert.mockRestore();
});

test('a value of last month does not count for this one', async () => {
  await choose(['waist']);
  await measurementsRepo.update(addDays(`${today.slice(0, 7)}-01`, -1), [
    { type: 'waist', size: { value: 84, unit: 'cm' } },
  ]);
  await open('/');
  await expectRow('0 of 1', colors.light.textMuted);
});
