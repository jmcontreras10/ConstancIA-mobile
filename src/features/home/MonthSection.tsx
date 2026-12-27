import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import type { LocalDay } from '@/shared/dates/localDay';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { HomeRow } from './HomeRow';
import { countLogged } from './measurements';
import { useMonthMeasurements } from './useMeasurements';

/** What is logged once a month. */
export function MonthSection({ today }: { today: LocalDay }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: profile } = useProfile();
  const { status, data: days, reload } = useMonthMeasurements(today);

  const chosen = profile?.measurements;
  // Hidden when the user chose to measure nothing.
  if (!profile || status === 'loading' || chosen?.length === 0) return null;

  const total = chosen?.length ?? 0;
  const count = countLogged(chosen ?? [], days ?? []);
  const text = chosen ? t('measurements.progress', { count, total }) : t('measurements.pending');

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {t('measurements.month')}
      </Text>
      {status === 'error' ? (
        <LoadError onRetry={() => void reload()} />
      ) : (
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          <HomeRow
            first
            name={t('measurements.name')}
            icon="body-outline"
            status={text}
            spoken={text}
            saved={count > 0}
            logged={Boolean(chosen) && count === total}
            onPress={() => router.navigate('/measurements')}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  group: { borderRadius: radii.md, paddingHorizontal: spacing.md },
});
