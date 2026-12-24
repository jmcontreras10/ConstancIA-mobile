import type { SQLiteDatabase } from 'expo-sqlite';

import type { NewProfile } from './profileRepo';

const profile: NewProfile = {
  name: 'Alex',
  dateOfBirth: '1990-05-21',
  height: { value: 70.5, unit: 'in' },
  language: 'es',
  preferredUnits: { weight: 'kg', length: 'in' },
};

const sqlite = jest.requireMock<typeof import('expo-sqlite') & { deleteAllFiles: () => void }>(
  'expo-sqlite',
);

/** Loads the repositories as if the app had just been opened, keeping the saved data. */
function openApp() {
  let modules!: {
    profileRepo: (typeof import('./profileRepo'))['profileRepo'];
    getDatabase: (typeof import('./database'))['getDatabase'];
  };
  jest.isolateModules(() => {
    jest.doMock('expo-sqlite', () => sqlite);
    modules = {
      profileRepo: jest.requireActual<typeof import('./profileRepo')>('./profileRepo').profileRepo,
      getDatabase: jest.requireActual<typeof import('./database')>('./database').getDatabase,
    };
  });
  return modules;
}

beforeEach(() => sqlite.deleteAllFiles());

describe('profile', () => {
  test('is null at first, and still there after reopening', async () => {
    const { profileRepo } = openApp();
    expect(await profileRepo.get()).toBeNull();

    await profileRepo.create(profile);

    const saved = await openApp().profileRepo.get();
    expect(saved).toEqual({ ...profile, _id: expect.any(String) });
    expect(saved?._id).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('changes only what is asked, even with two changes at once', async () => {
    const { profileRepo } = openApp();
    await profileRepo.create(profile);
    const before = await profileRepo.get();

    await Promise.all([
      profileRepo.update({ language: 'en' }),
      profileRepo.update({ preferredUnits: { weight: 'lb', length: 'in' } }),
    ]);

    expect(await profileRepo.get()).toEqual({
      ...before,
      language: 'en',
      preferredUnits: { weight: 'lb', length: 'in' },
    });
  });

  test('switching a preferred unit and back leaves the height as entered', async () => {
    const { profileRepo } = openApp();
    await profileRepo.create(profile);
    const before = await profileRepo.get();

    await profileRepo.update({ preferredUnits: { weight: 'kg', length: 'cm' } });
    expect((await profileRepo.get())?.height).toEqual({ value: 70.5, unit: 'in' });
    await profileRepo.update({ preferredUnits: { weight: 'kg', length: 'in' } });

    expect(await profileRepo.get()).toEqual(before);
  });

  test('never saves something invalid, and keeps working afterwards', async () => {
    const { profileRepo } = openApp();
    await profileRepo.create(profile);

    await expect(profileRepo.update({ name: ' ' })).rejects.toThrow();
    await expect(profileRepo.update({ height: { value: 5, unit: 'cm' } })).rejects.toThrow();
    await expect(profileRepo.create(profile)).rejects.toThrow();
    expect((await profileRepo.get())?.name).toBe('Alex');

    await profileRepo.update({ name: 'Sam' });
    expect((await profileRepo.get())?.name).toBe('Sam');
  });
});

describe('migrations', () => {
  const { migrate, migrations } = jest.requireActual<typeof import('./migrations')>('./migrations');

  const addNickname = async (db: SQLiteDatabase) => {
    await db.execAsync(`UPDATE profile SET doc = json_set(doc, '$.nickname', 'none')`);
  };

  test('an update changes the shape of the data without losing any', async () => {
    const { profileRepo, getDatabase } = openApp();
    await profileRepo.create(profile);
    const before = await profileRepo.get();
    const db = await getDatabase();

    await migrate(db, [...migrations, addNickname]);

    expect(await profileRepo.get()).toEqual({ ...before, nickname: 'none' });
  });

  test('a step that fails changes nothing and runs again next time', async () => {
    const { profileRepo, getDatabase } = openApp();
    await profileRepo.create(profile);
    const before = await profileRepo.get();
    const db = await getDatabase();
    const failing = async () => {
      await addNickname(db);
      throw new Error('Interrupted');
    };

    await expect(migrate(db, [...migrations, failing])).rejects.toThrow('Interrupted');
    expect(await profileRepo.get()).toEqual(before);

    await migrate(db, [...migrations, addNickname]);
    expect(await profileRepo.get()).toHaveProperty('nickname', 'none');
  });
});

test('if the database cannot be opened, the next try opens it', async () => {
  jest.mocked(sqlite.openDatabaseAsync).mockRejectedValueOnce(new Error('Disk error'));
  const { profileRepo } = openApp();

  await expect(profileRepo.get()).rejects.toThrow('Disk error');
  expect(await profileRepo.get()).toBeNull();
});
