import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { i18n, resources } from '@/shared/i18n';
import { catalogRepo } from '@/shared/repositories/catalogRepo';
import { getDatabase } from '@/shared/repositories/database';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';

import { ExercisePicker } from './ExercisePicker';

const { exercises } = resources.en.translation;
const es = resources.es.translation.exercises;

const onPick = jest.fn();
const onCreate = jest.fn();
const onDetails = jest.fn();
const button = (name: string) => screen.getByRole('button', { name });
const type = (text: string) => fireEvent.changeText(screen.getByLabelText(exercises.search), text);

async function openPicker() {
  await render(<ExercisePicker onPick={onPick} onCreate={onCreate} onDetails={onDetails} />);
  await screen.findByLabelText(exercises.search);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await (await getDatabase()).execAsync('DELETE FROM catalog; DELETE FROM exercises');
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('searches by name, filters by muscle group and gives the chosen one', async () => {
  await openPicker();
  await type('row');
  expect(screen.queryByRole('button', { name: 'Squat' })).toBeNull();
  await fireEvent.press(button('Dumbbell row'));
  expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'dumbbell-row' }), {
    search: 'row',
    group: null,
  });

  await fireEvent.press(button('Details: Dumbbell row'));
  expect(onDetails).toHaveBeenCalledWith(expect.objectContaining({ id: 'dumbbell-row' }));
  expect(onPick).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole('radio', { name: exercises.groups.cardio }));
  expect(button('Rowing machine')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Dumbbell row' })).toBeNull();
});

test('offers to create what does not exist, with the chosen group', async () => {
  await openPicker();
  await type('squat');
  expect(screen.queryByRole('button', { name: 'Create “squat”' })).toBeNull();

  await fireEvent.press(screen.getByRole('radio', { name: exercises.groups.biceps }));
  await type('Zottman curl');
  await fireEvent.press(button('Create “Zottman curl”'));
  expect(onCreate).toHaveBeenCalledWith('Zottman curl', 'biceps');
});

test('shows the exercises of a new catalog without reopening it', async () => {
  await openPicker();
  await act(() =>
    catalogRepo.update({
      version: 2,
      exercises: [
        {
          _id: 'landmine-press',
          name: { en: 'Landmine press', es: 'Press landmine' },
          description: { en: 'Press the bar.', es: 'Empuja la barra.' },
          muscleGroup: 'shoulders',
        },
      ],
    }),
  );
  expect(await screen.findByRole('button', { name: 'Landmine press' })).toBeOnTheScreen();
});

test('in Spanish the catalog is translated, and the own ones stay as typed', async () => {
  await exercisesRepo.save({ name: 'Zottman curl' });
  await openPicker();
  await act(async () => {
    await i18n.changeLanguage('es');
  });

  expect(button('Remo con mancuerna')).toBeOnTheScreen();
  expect(button('Zottman curl')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: es.groups.chest })).toBeOnTheScreen();
});
