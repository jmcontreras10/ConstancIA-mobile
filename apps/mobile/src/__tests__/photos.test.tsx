import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { Alert, StyleSheet } from 'react-native';

import { addDays, toLocalDay } from '@/shared/dates/localDay';
import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { colors } from '@/shared/theme/theme';
import { type Pose, poses } from '@/shared/types/photo';

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

// The tests look at the same files as the app.
jest.mock('expo-file-system');
const { files } = jest.requireMock<{ files: Set<string> }>('expo-file-system');
const { log, photos, tabs, errors } = resources.en.translation;
const today = toLocalDay(new Date());

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const label = (pose: Pose) => `Photo: ${photos.poses[pose]}`;
const saved = () => photosRepo.between('2000-01-01', today);

let next = 0;
/** A temporary file, as the camera or the gallery leaves it. */
function picked() {
  const uri = `file:///cache/${++next}.jpg`;
  files.add(uri);
  return uri;
}
const result = () => ({ canceled: false, assets: [{ uri: picked() }] }) as never;

let alert: jest.SpyInstance;
/** Taps a button of the last question. */
async function answer(text: string) {
  const buttons = alert.mock.lastCall?.[2] as { text: string; onPress?: () => void }[];
  await act(async () => buttons.find((button) => button.text === text)?.onPress?.());
}

const expectPose = (pose: Pose, value: string) =>
  waitFor(() =>
    expect(
      screen.getByRole('button', { name: label(pose) }).props.accessibilityValue,
    ).toMatchObject({ text: value }),
  );

async function expectRow(text: string, color: string) {
  await screen.findByRole('header', { name: tabs.home });
  const row = await screen.findByRole('button', { name: photos.name });
  const status = await within(row).findByText(text);
  expect(StyleSheet.flatten(status.props.style).color).toBe(color);
}

beforeEach(async () => {
  jest.clearAllMocks();
  files.clear();
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.mocked(requestCameraPermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest.mocked(launchCameraAsync).mockImplementation(async () => result());
  jest.mocked(launchImageLibraryAsync).mockImplementation(async () => result());
  await (await getDatabase()).execAsync('DELETE FROM profile; DELETE FROM photos');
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

afterEach(() => alert.mockRestore());

test('the row stays gray with two photos, and turns green with the third', async () => {
  await open('/');
  await expectRow('0 of 3', colors.light.textMuted);
  await press(photos.name);
  await press(label('front'));
  await answer(photos.camera);
  await expectPose('front', photos.saved);
  await press(label('side'));
  await answer(photos.gallery);
  await expectPose('side', photos.saved);
  await expectPose('back', photos.missing);
  expect(launchCameraAsync).toHaveBeenCalledTimes(1);
  expect(launchImageLibraryAsync).toHaveBeenCalledTimes(1);

  await press(resources.en.translation.navigation.back);
  await expectRow('2 of 3', colors.light.textMuted);
  await press(photos.name);
  await press(label('back'));
  await answer(photos.camera);
  await expectPose('back', photos.saved);

  // Reopening the app.
  await screen.unmount();
  await open('/');
  await expectRow('3 of 3', colors.light.success);
});

test('a saved photo opens large, and can be changed or deleted', async () => {
  await photosRepo.save(today, 'front', picked());
  const [before] = await saved();
  await open('/photos');
  await press(label('front'));
  expect((await screen.findByRole('image')).props.source).toEqual({ uri: photosRepo.uri(before) });

  await press(photos.change);
  await answer(photos.gallery);
  await waitFor(() =>
    expect(screen.getByRole('image').props.source).not.toEqual({ uri: photosRepo.uri(before) }),
  );
  expect(files.size).toBe(1);

  await press(photos.delete);
  expect(await saved()).toHaveLength(1);
  await answer(photos.delete);
  await expectPose('front', photos.missing);
  expect(await saved()).toEqual([]);
  expect(files.size).toBe(0);
});

test('is saved on the chosen day', async () => {
  await open('/photos');
  await press(log.yesterday);
  await expectPose('side', photos.missing);
  await press(label('side'));
  await answer(photos.gallery);
  await expectPose('side', photos.saved);
  expect(await saved()).toMatchObject([{ date: addDays(today, -1), pose: 'side' }]);
});

test('canceling, having no permission or an error save nothing', async () => {
  await open('/photos');
  await press(label('front'));
  jest.mocked(launchCameraAsync).mockResolvedValueOnce({ canceled: true, assets: null });
  await answer(photos.camera);
  expect(alert).toHaveBeenCalledTimes(1);

  jest.mocked(requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await answer(photos.camera);
  expect(alert.mock.lastCall?.[0]).toBe(photos.noCamera);
  expect(launchCameraAsync).toHaveBeenCalledTimes(1);

  await press(label('front'));
  jest.mocked(launchImageLibraryAsync).mockRejectedValueOnce(new Error('Broken'));
  await answer(photos.gallery);
  expect(alert.mock.lastCall?.[0]).toBe(errors.saveTitle);
  expect(await saved()).toEqual([]);
});

test('photos of last month do not count for this one', async () => {
  const lastMonth = addDays(`${today.slice(0, 7)}-01`, -1);
  for (const pose of poses) await photosRepo.save(lastMonth, pose, picked());
  await open('/');
  await expectRow('0 of 3', colors.light.textMuted);
});
