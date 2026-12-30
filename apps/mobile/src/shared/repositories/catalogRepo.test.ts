import { catalogRepo } from './catalogRepo';
import { getDatabase } from './database';
import { exercisesRepo } from './exercisesRepo';

const landmine = {
  _id: 'landmine-press',
  name: { en: 'Landmine press', es: 'Press landmine' },
  description: { en: 'Press the end of the bar.', es: 'Empuja la punta de la barra.' },
  muscleGroup: 'shoulders',
};
const ids = async () => (await catalogRepo.get()).exercises.map(({ _id }) => _id);

beforeEach(async () => {
  await (await getDatabase()).execAsync('DELETE FROM catalog; DELETE FROM exercises');
});

test('without any update there is the catalog included in the app', async () => {
  expect(await ids()).toHaveLength(63);
});

test('a newer catalog adds exercises and corrects others, and keeps the rest', async () => {
  const { version, exercises } = await catalogRepo.get();
  const squat = exercises.find(({ _id }) => _id === 'squat')!;
  const corrected = { ...squat, link: 'https://example.com/squat' };
  await catalogRepo.update({ version: version + 1, exercises: [corrected, landmine] });

  const updated = await catalogRepo.get();
  expect(updated.version).toBe(version + 1);
  expect(updated.exercises).toHaveLength(64);
  expect(updated.exercises).toContainEqual(corrected);
  expect(updated.exercises).toContainEqual(landmine);
});

test('an update never touches what the user created, even with the same name', async () => {
  await exercisesRepo.save({ name: 'Landmine press' });
  const [mine] = await exercisesRepo.all();
  await catalogRepo.update({ version: 2, exercises: [landmine] });

  expect(await exercisesRepo.all()).toEqual([mine]);
  await exercisesRepo.save({ name: 'Landmine press', description: 'Mine' }, mine._id);
  expect(await exercisesRepo.all()).toEqual([{ ...mine, description: 'Mine' }]);
  await expect(exercisesRepo.save({ name: 'Landmine press' })).rejects.toThrow();
});

test('a catalog that is not newer, or not valid, changes nothing', async () => {
  await catalogRepo.update({ version: 1, exercises: [landmine] });
  await expect(
    catalogRepo.update({ version: 2, exercises: [landmine, { ...landmine, muscleGroup: 'neck' }] }),
  ).rejects.toThrow();
  await expect(
    catalogRepo.update({ version: 2, exercises: [{ ...landmine, name: { en: 'Only English' } }] }),
  ).rejects.toThrow();
  expect(await ids()).toHaveLength(63);
});
