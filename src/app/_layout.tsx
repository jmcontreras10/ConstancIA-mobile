import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';

import { i18n } from '@/shared/i18n';
import { useTheme } from '@/shared/theme/useTheme';

export default function RootLayout() {
  const { colors } = useTheme();

  // The color behind every screen, seen for a moment when the app opens or the theme changes.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  return (
    <I18nextProvider i18n={i18n}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </I18nextProvider>
  );
}
