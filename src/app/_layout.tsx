import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { useToday } from '@/shared/dates/useToday';
import { i18n } from '@/shared/i18n';
import { useProfile } from '@/shared/profile/useProfile';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

/** The phone's own sheet, which comes up from the bottom and closes by dragging it down. */
const sheet = {
  presentation: 'formSheet' as const,
  sheetAllowedDetents: [0.5, 1],
  sheetGrabberVisible: true,
};

export default function RootLayout() {
  const { colors } = useTheme();
  const { status, data: profile, reload } = useProfile();
  const [languageReady, setLanguageReady] = useState(false);
  const today = useToday();
  const savedLanguage = profile?.language;

  // The color behind every screen, seen for a moment when the app opens or the theme changes.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  // The saved language, applied before the first screen and each time it changes.
  useEffect(() => {
    if (status !== 'ready') return;
    const applied = savedLanguage ? i18n.changeLanguage(savedLanguage) : Promise.resolve();
    void applied.then(() => setLanguageReady(true));
  }, [status, savedLanguage]);

  // A scheduled plan starts by itself. If this fails, it is tried again the next time.
  useEffect(() => {
    if (status === 'ready') plansRepo.activateDue(today).catch(() => {});
  }, [status, today]);

  return (
    <I18nextProvider i18n={i18n}>
      <StatusBar style="auto" />
      {status === 'error' ? (
        <View style={[styles.fill, styles.error, { backgroundColor: colors.background }]}>
          <LoadError onRetry={() => void reload()} />
        </View>
      ) : languageReady ? (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={Boolean(profile)}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="log/[item]" />
            <Stack.Screen name="measurements/index" />
            <Stack.Screen name="measurements/choose" />
            <Stack.Screen name="photos/index" />
            <Stack.Screen name="photos/[pose]" />
            <Stack.Screen name="progress/[metric]" />
            <Stack.Screen name="progress/exercise" />
            <Stack.Screen name="progress/exercises" />
            <Stack.Screen name="progress/records" />
            <Stack.Screen name="progress/whale" />
            <Stack.Screen name="progress/photos" />
            <Stack.Screen name="progress/compare" />
            <Stack.Screen name="progress/consistency" />
            <Stack.Screen name="exercises/[id]" />
            <Stack.Screen name="exercises/form" />
            <Stack.Screen name="workout/(log)" />
            <Stack.Screen name="workout/finish" />
            <Stack.Screen name="workout/group" />
            <Stack.Screen name="workout/per-side" options={sheet} />
            <Stack.Screen name="workout/exercise-history" options={sheet} />
            <Stack.Screen name="workout/summary" />
            <Stack.Screen name="plans/[id]/index" />
            <Stack.Screen name="plans/[id]/goal" />
            <Stack.Screen name="plans/[id]/session" />
            <Stack.Screen name="plans/[id]/add" />
            <Stack.Screen name="plans/[id]/group" />
            <Stack.Screen name="plans/[id]/exercise" />
            <Stack.Screen name="history/index" />
            <Stack.Screen name="history/[id]/index" />
            <Stack.Screen name="history/[id]/exercise" />
            <Stack.Screen name="history/[id]/details" />
            <Stack.Screen name="history/[id]/group" />
          </Stack.Protected>
          <Stack.Protected guard={!profile}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
        </Stack>
      ) : (
        <View style={[styles.fill, { backgroundColor: colors.background }]} />
      )}
    </I18nextProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  error: { justifyContent: 'center', padding: spacing.lg },
});
