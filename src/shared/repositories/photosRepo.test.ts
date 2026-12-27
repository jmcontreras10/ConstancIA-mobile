import { getDatabase } from './database';
import { photosRepo } from './photosRepo';

// The tests look at the same files as the app.
jest.mock('expo-file-system');
const { files } = jest.requireMock<{ files: Set<string> }>('expo-file-system');

const monday = '2026-11-30';
const tuesday = '2026-12-01';

/** A temporary file, as the camera leaves it. */
function picked(name: string) {
  const uri = `file:///cache/${name}`;
  files.add(uri);
  return uri;
}

beforeEach(async () => {
  files.clear();
  await (await getDatabase()).execAsync('DELETE FROM photos');
});

test('keeps the file inside the app, and only its name in the document', async () => {
  await photosRepo.save(tuesday, 'front', picked('one.JPG'));
  const [photo] = await photosRepo.between(tuesday, tuesday);

  expect(photo).toEqual({
    _id: expect.any(String),
    date: tuesday,
    pose: 'front',
    fileName: expect.stringMatching(/^[\w-]+\.jpg$/),
  });
  expect([...files]).toEqual([photosRepo.uri(photo)]);
});

test('changing a photo replaces its file, and deleting it leaves none', async () => {
  await photosRepo.save(tuesday, 'front', picked('one.jpg'));
  const [before] = await photosRepo.between(tuesday, tuesday);
  await photosRepo.save(tuesday, 'front', picked('two.jpg'));
  const [after, ...others] = await photosRepo.between(tuesday, tuesday);

  expect(others).toEqual([]);
  expect(after._id).toBe(before._id);
  expect([...files]).toEqual([photosRepo.uri(after)]);
  expect(after.fileName).not.toBe(before.fileName);

  await photosRepo.remove(tuesday, 'front');
  expect(await photosRepo.between(tuesday, tuesday)).toEqual([]);
  expect(files.size).toBe(0);
  await photosRepo.remove(tuesday, 'front');
});

test('each day and pose has its own, from oldest to newest', async () => {
  await photosRepo.save(tuesday, 'front', picked('one.jpg'));
  await photosRepo.save(monday, 'front', picked('two.jpg'));
  await photosRepo.save(monday, 'back', picked('three.jpg'));

  const all = await photosRepo.between(monday, tuesday);
  expect(all.map(({ date }) => date)).toEqual([monday, monday, tuesday]);
  expect(await photosRepo.between(tuesday, tuesday)).toHaveLength(1);
});

test('if it cannot be saved, no file is left and the old photo stays', async () => {
  await expect(photosRepo.save('2999-01-01', 'front', picked('one.jpg'))).rejects.toThrow();
  expect(files.size).toBe(0);

  await photosRepo.save(tuesday, 'front', picked('two.jpg'));
  await expect(photosRepo.save(tuesday, 'front', 'file:///cache/gone.jpg')).rejects.toThrow();
  const [photo] = await photosRepo.between(tuesday, tuesday);
  expect([...files]).toEqual([photosRepo.uri(photo)]);
});
