import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';
import { profileRepo } from '@/shared/repositories/profileRepo';

const { exercises, tabs } = resources.en.translation;
const es = resources.es.translation;

const button = (name: string) => screen.getByRole('button', { name });
const findButton = (name: string) => screen.findByRole('button', { name });
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);
const header = (name: string) => screen.findByRole('header', { name });

async function openList() {
  await renderRouter('./src/app');
  await screen.findByRole('header', { name: tabs.home });
  await fireEvent.press(screen.getByRole('tab', { name: tabs.plan }));
  await fireEvent.press(button(exercises.title));
  await screen.findByLabelText(exercises.search);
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

test('searches by name and filters by muscle group', async () => {
  await openList();
  expect(button('Squat')).toBeOnTheScreen();

  await type(exercises.search, 'row');
  expect(button('Dumbbell row')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Squat' })).toBeNull();

  await fireEvent.press(screen.getByRole('radio', { name: exercises.groups.cardio }));
  expect(button('Rowing machine')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Dumbbell row' })).toBeNull();
});

test('a starter exercise shows its description and has no way to be edited', async () => {
  await openList();
  await fireEvent.press(button('Squat'));

  await header('Squat');
  expect(screen.getByText(resources.en.exercises.squat.description)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: exercises.edit })).toBeNull();
});

test('the form does not open a starter exercise', async () => {
  await renderRouter('./src/app', { initialUrl: '/exercises/form?id=squat' });
  await header(exercises.title);
});

test('creates an exercise from the search, then edits it', async () => {
  await openList();
  await fireEvent.press(screen.getByRole('radio', { name: exercises.groups.biceps }));
  await type(exercises.search, 'Zottman curl');
  await fireEvent.press(button('Create “Zottman curl”'));

  await header(exercises.new);
  expect(await screen.findByLabelText(exercises.fields.name)).toHaveDisplayValue('Zottman curl');
  await fireEvent.press(button(exercises.save));

  await fireEvent.press(await findButton('Zottman curl'));
  await header('Zottman curl');
  await fireEvent.press(button(exercises.edit));
  await type(exercises.fields.name, 'Zottman');
  await type(exercises.fields.description, 'Slow on the way down');
  await fireEvent.press(button(exercises.save));

  await header('Zottman');
  expect(screen.getByText('Slow on the way down')).toBeOnTheScreen();
  expect(await exercisesRepo.all()).toEqual([
    {
      _id: expect.any(String),
      name: 'Zottman',
      description: 'Slow on the way down',
      muscleGroup: 'biceps',
    },
  ]);
});

test('a name that already exists is rejected, in any language', async () => {
  await openList();
  await fireEvent.press(button(exercises.new));

  await type(exercises.fields.name, 'dumbbell ROW');
  await fireEvent.press(button(exercises.save));
  expect(screen.getByText('This exercise already exists: Dumbbell row.')).toBeOnTheScreen();

  await type(exercises.fields.name, 'Remo con mancuerna');
  expect(screen.getByText('This exercise already exists: Dumbbell row.')).toBeOnTheScreen();
  expect(await exercisesRepo.all()).toEqual([]);
  await expect(exercisesRepo.save({ name: 'Dumbbell row' })).rejects.toThrow();
});

test('opens the link, and says so when it fails', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await exercisesRepo.save({ name: 'Zottman curl', link: 'https://example.com' });
  await openList();
  await fireEvent.press(button('Zottman curl'));
  await fireEvent.press(await findButton(exercises.openLink));

  expect(open).toHaveBeenCalledWith('https://example.com');
  await waitFor(() => expect(alert).toHaveBeenCalledWith(exercises.linkFailed));
});

test('in Spanish the starter list is translated, and the own ones stay as typed', async () => {
  await exercisesRepo.save({ name: 'Zottman curl' });
  await openList();
  await act(() => profileRepo.update({ language: 'es' }));

  expect(await findButton('Remo con mancuerna')).toBeOnTheScreen();
  expect(button('Zottman curl')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: es.exercises.groups.chest })).toBeOnTheScreen();
});
