import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet, useColorScheme } from 'react-native';

import { defaultLanguage, i18n, resources } from '@/shared/i18n';
import { colors } from '@/shared/theme/theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockedColorScheme = jest.mocked(useColorScheme);

const en = resources.en.translation;
const es = resources.es.translation;

const openApp = () => renderRouter('./src/app');
const tab = (name: string) => screen.getByRole('tab', { name });
const heading = (name: string) => screen.getByRole('header', { name });

beforeEach(async () => {
  mockedColorScheme.mockReturnValue('light');
  await act(async () => {
    await i18n.changeLanguage(defaultLanguage);
  });
});

test('opens on Home, in English, with the five tabs in order', async () => {
  await openApp();

  expect(heading('Home')).toBeOnTheScreen();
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
  ['Train', en.train.empty],
  ['Progress', en.progress.empty],
  ['Profile', en.profile.language],
  ['Home', en.home.empty],
])('opens %s from the bottom bar', async (name, text) => {
  await openApp();
  if (name === 'Home') await fireEvent.press(tab('Plan'));

  await fireEvent.press(tab(name));

  expect(heading(name)).toBeOnTheScreen();
  expect(screen.getByText(text)).toBeOnTheScreen();
  expect(tab(name)).toBeSelected();
});

test('changing the language in Profile updates every tab, and back again', async () => {
  await openApp();
  // Visit every tab first, so screens that are already open must update too.
  for (const name of Object.values(en.tabs)) await fireEvent.press(tab(name));

  await fireEvent.press(screen.getByRole('radio', { name: 'Español' }));

  expect(screen.getByRole('radio', { name: 'Español' })).toBeChecked();
  expect(screen.getByText(es.profile.language)).toBeOnTheScreen();
  for (const key of ['home', 'plan', 'train', 'progress'] as const) {
    await fireEvent.press(tab(es.tabs[key]));
    expect(heading(es.tabs[key])).toBeOnTheScreen();
    expect(screen.getByText(es[key].empty)).toBeOnTheScreen();
  }

  await fireEvent.press(tab(es.tabs.profile));
  await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
  expect(heading('Profile')).toBeOnTheScreen();
});

test.each(['light', 'dark'] as const)('uses the %s colors of the phone', async (scheme) => {
  mockedColorScheme.mockReturnValue(scheme);

  await openApp();

  expect(StyleSheet.flatten(heading('Home').props.style).color).toBe(colors[scheme].text);
});
