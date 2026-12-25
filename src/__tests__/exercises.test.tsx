import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';

const { exercises, tabs } = resources.en.translation;

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const button = (name: string) => screen.getByRole('button', { name });
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
const header = (name: string) => screen.findByRole('header', { name });

async function saveMine(link?: string) {
  await exercisesRepo.save({ name: 'Zottman curl', muscleGroup: 'biceps', link });
  return (await exercisesRepo.all())[0]._id;
}

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM profile; DELETE FROM exercises');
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

test('an exercise of the catalog shows its description and has no way to be edited', async () => {
  await open('/exercises/running');
  await header('Running');
  expect(screen.getByText('Outdoors or on a treadmill.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: exercises.edit })).toBeNull();
});

test('the form does not open an exercise of the catalog', async () => {
  await open('/exercises/form?id=squat');
  await header(tabs.home);
});

test('creates an exercise with what was searched', async () => {
  await open('/exercises/form?name=Zottman curl&group=biceps');
  await header(exercises.new);
  expect(await screen.findByLabelText(exercises.fields.name)).toHaveDisplayValue('Zottman curl');
  await fireEvent.press(button(exercises.save));

  await header(tabs.home);
  expect(await exercisesRepo.all()).toEqual([
    { _id: expect.any(String), name: 'Zottman curl', muscleGroup: 'biceps' },
  ]);
});

test('edits an exercise the user created', async () => {
  const id = await saveMine();
  await open(`/exercises/${id}`);
  await header('Zottman curl');
  await fireEvent.press(button(exercises.edit));
  await type(exercises.fields.name, 'Zottman');
  await type(exercises.fields.description, 'Slow on the way down');
  await fireEvent.press(button(exercises.save));

  await header('Zottman');
  expect(screen.getByText('Slow on the way down')).toBeOnTheScreen();
  expect(await exercisesRepo.all()).toEqual([
    { _id: id, name: 'Zottman', description: 'Slow on the way down', muscleGroup: 'biceps' },
  ]);
});

test('a name that already exists is rejected, in any language', async () => {
  await open('/exercises/form');
  await type(exercises.fields.name, 'dumbbell ROW');
  await fireEvent.press(button(exercises.save));
  expect(screen.getByText('This exercise already exists: Dumbbell row.')).toBeOnTheScreen();

  await type(exercises.fields.name, 'Remo con mancuerna');
  expect(screen.getByText('This exercise already exists: Dumbbell row.')).toBeOnTheScreen();
  expect(await exercisesRepo.all()).toEqual([]);
  await expect(exercisesRepo.save({ name: 'Dumbbell row' })).rejects.toThrow();
});

test('opens the link, and says so when it fails', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const id = await saveMine('https://example.com');
  await open(`/exercises/${id}`);
  await fireEvent.press(await screen.findByRole('button', { name: exercises.openLink }));

  expect(openURL).toHaveBeenCalledWith('https://example.com');
  await waitFor(() => expect(alert).toHaveBeenCalledWith(exercises.linkFailed));
});
