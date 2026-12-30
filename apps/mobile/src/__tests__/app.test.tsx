import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, StyleSheet, useColorScheme } from 'react-native';

import { i18n, resources } from '@/shared/i18n';
import { getDatabase } from '@/shared/repositories/database';
import { type NewProfile, profileRepo } from '@/shared/repositories/profileRepo';
import { colors } from '@/shared/theme/theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: (props: object) => <View testID="date-picker" {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const mockedColorScheme = jest.mocked(useColorScheme);

const en = resources.en.translation;
const es = resources.es.translation;

const alex: NewProfile = {
  name: 'Alex',
  dateOfBirth: '1990-05-21',
  height: { value: 174.5, unit: 'cm' },
  language: 'en',
  preferredUnits: { weight: 'kg', length: 'cm' },
};

const tab = (name: string) => screen.getByRole('tab', { name });
const heading = (name: string) => screen.getByRole('header', { name });
const option = (name: string) => screen.getByRole('radio', { name });
const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByLabelText(name);

/** Opens the app, as if it had been closed before, and waits for its first screen. */
async function openApp(firstScreen: string) {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  await renderRouter('./src/app');
  await screen.findByRole('header', { name: firstScreen });
}

async function chooseDate(label: string, date: Date) {
  await fireEvent.press(button(label));
  await fireEvent(screen.getByTestId('date-picker'), 'valueChange', {}, date);
  // The bar of the description, which here is always drawn, has a button with the same name.
  await fireEvent.press(screen.getAllByRole('button', { name: en.date.done })[0]);
}

beforeEach(async () => {
  mockedColorScheme.mockReturnValue('light');
  await (await getDatabase()).execAsync('DELETE FROM profile; DELETE FROM dailyLogs');
});

describe('onboarding', () => {
  test('a new install opens it in English, and says what is missing', async () => {
    await openApp(en.onboarding.title);

    await fireEvent.press(button(en.onboarding.finish));

    expect(option('English')).toBeChecked();
    expect(screen.getByText(en.profile.errors.name)).toBeOnTheScreen();
    expect(screen.getByText(en.profile.errors.dateOfBirth)).toBeOnTheScreen();
    expect(screen.getByText(en.profile.errors.height)).toBeOnTheScreen();
    expect(await profileRepo.get()).toBeNull();
  });

  test('rejects a date of birth in the future', async () => {
    await openApp(en.onboarding.title);
    const nextYear = new Date(new Date().getFullYear() + 1, 0, 1);

    await chooseDate(en.profile.dateOfBirth, nextYear);
    await fireEvent.press(button(en.onboarding.finish));

    expect(screen.getByText(en.profile.errors.dateOfBirthRange)).toBeOnTheScreen();
  });

  test('saves everything, opens Home, and does not appear again', async () => {
    await openApp(en.onboarding.title);
    await fireEvent.changeText(field(en.profile.name), 'Alex');
    await chooseDate(en.profile.dateOfBirth, new Date(1990, 4, 21));
    await fireEvent.press(option('in'));
    await fireEvent.changeText(field(en.profile.height), '68,7');
    await fireEvent.press(option('Español'));
    await fireEvent.press(button(es.onboarding.finish));

    expect(await screen.findByRole('header', { name: es.tabs.home })).toBeOnTheScreen();
    expect(await profileRepo.get()).toEqual({
      _id: expect.any(String),
      name: 'Alex',
      dateOfBirth: '1990-05-21',
      height: { value: 68.7, unit: 'in' },
      language: 'es',
      preferredUnits: { weight: 'kg', length: 'in' },
    });

    await screen.unmount();
    await openApp(es.tabs.home);
  });
});

describe('with a saved profile', () => {
  beforeEach(() => profileRepo.create(alex));

  test('opens on Home, with the five tabs in order', async () => {
    await openApp('Home');

    expect(screen.getAllByRole('tab').map((item) => item.props.accessibilityLabel)).toEqual([
      'Home',
      'Plan',
      'Train',
      'Progress',
      'Profile',
    ]);
  });

  test.each([
    ['Plan', en.plan.empty],
    ['Train', en.train.start],
    ['Progress', en.progress.toLog.weight],
    ['Profile', en.profile.language],
    ['Home', en.log.steps.time],
  ])('opens %s from the bottom bar', async (name, text) => {
    await openApp('Home');
    if (name === 'Home') await fireEvent.press(tab('Plan'));

    await fireEvent.press(tab(name));

    expect(heading(name)).toBeOnTheScreen();
    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(tab(name)).toBeSelected();
  });

  test('changing the language in Profile updates every tab and only the language', async () => {
    await openApp('Home');
    const before = await profileRepo.get();
    // Visit every tab first, so screens that are already open must update too.
    for (const name of Object.values(en.tabs)) await fireEvent.press(tab(name));
    expect((await screen.findByLabelText(en.profile.height)).props.value).toBe('174.5');

    await fireEvent.press(option('Español'));

    expect(await screen.findByText(es.profile.language)).toBeOnTheScreen();
    expect(option('Español')).toBeChecked();
    expect(field(es.profile.height).props.value).toBe('174,5');
    expect(screen.queryByRole('button', { name: es.profile.save })).toBeNull();
    expect(await profileRepo.get()).toEqual({ ...before, language: 'es' });
    await fireEvent.press(tab(es.tabs.home));
    expect(await screen.findByRole('button', { name: es.log.steps.name })).toBeOnTheScreen();
    for (const [key, text] of [
      ['plan', es.plan.empty],
      ['progress', es.progress.toLog.weight],
    ] as const) {
      await fireEvent.press(tab(es.tabs[key]));
      expect(heading(es.tabs[key])).toBeOnTheScreen();
      expect(await screen.findByText(text)).toBeOnTheScreen();
    }
    await fireEvent.press(tab(es.tabs.train));
    expect(await screen.findByText(es.train.start)).toBeOnTheScreen();
  });

  test('every field can be changed in Profile, with one Save button', async () => {
    await openApp('Home');
    await fireEvent.press(tab('Profile'));
    expect((await screen.findByLabelText(en.profile.name)).props.value).toBe('Alex');
    expect(screen.queryByRole('button', { name: en.profile.save })).toBeNull();

    await fireEvent.changeText(field(en.profile.name), 'Sam ');
    await chooseDate(en.profile.dateOfBirth, new Date(1985, 0, 2));
    await fireEvent.changeText(field(en.profile.height), '70');
    await fireEvent.press(screen.getAllByRole('radio', { name: 'in' })[0]);
    await fireEvent.changeText(field(en.profile.description), 'Back to training');
    await fireEvent.press(button(en.profile.save));

    await waitFor(() => expect(screen.queryByRole('button', { name: en.profile.save })).toBeNull());
    expect(field(en.profile.name).props.value).toBe('Sam');
    expect(await profileRepo.get()).toEqual({
      ...alex,
      _id: expect.any(String),
      name: 'Sam',
      dateOfBirth: '1985-01-02',
      height: { value: 70, unit: 'in' },
      description: 'Back to training',
    });
  });

  test('the keyboard of a number has a key to close it, and a tall box adds lines', async () => {
    await openApp('Home');
    await fireEvent.press(tab('Profile'));

    const height = await screen.findByLabelText(en.profile.height);
    expect(height.props).toMatchObject({
      keyboardType: 'numbers-and-punctuation',
      returnKeyType: 'done',
    });
    expect(field(en.profile.description).props.submitBehavior).toBeUndefined();
  });

  test('Profile does not save an empty name', async () => {
    await openApp('Home');
    await fireEvent.press(tab('Profile'));

    await fireEvent.changeText(await screen.findByLabelText(en.profile.name), '');
    await fireEvent.press(button(en.profile.save));

    expect(screen.getByText(en.profile.errors.name)).toBeOnTheScreen();
    expect((await profileRepo.get())?.name).toBe('Alex');
  });

  test('preferred units are saved on their own, without losing unsaved edits', async () => {
    await openApp('Home');
    await fireEvent.press(tab('Profile'));
    await fireEvent.changeText(await screen.findByLabelText(en.profile.name), 'Sam');

    await fireEvent.press(option('lb'));

    await waitFor(() => expect(option('lb')).toBeChecked());
    expect(await profileRepo.get()).toMatchObject({
      name: 'Alex',
      height: alex.height,
      preferredUnits: { weight: 'lb', length: 'cm' },
    });
    expect(field(en.profile.name).props.value).toBe('Sam');
  });

  test('says so when something could not be saved, and keeps the edits', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.spyOn(profileRepo, 'update').mockRejectedValueOnce(new Error('Disk full'));
    await openApp('Home');
    await fireEvent.press(tab('Profile'));
    await fireEvent.changeText(await screen.findByLabelText(en.profile.name), 'Sam');

    await fireEvent.press(button(en.profile.save));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(en.errors.saveTitle, en.errors.saveMessage),
    );
    expect(field(en.profile.name).props.value).toBe('Sam');
    expect(button(en.profile.save)).toBeOnTheScreen();
  });

  test.each(['light', 'dark'] as const)('uses the %s colors of the phone', async (scheme) => {
    mockedColorScheme.mockReturnValue(scheme);

    await openApp('Home');

    expect(StyleSheet.flatten(heading('Home').props.style).color).toBe(colors[scheme].text);
  });
});

test('if the data cannot be opened, the app says so and can try again', async () => {
  await profileRepo.create(alex);
  jest.spyOn(profileRepo, 'get').mockRejectedValueOnce(new Error('Disk error'));
  await renderRouter('./src/app');

  await fireEvent.press(await screen.findByRole('button', { name: en.errors.retry }));

  expect(await screen.findByRole('header', { name: 'Home' })).toBeOnTheScreen();
});
