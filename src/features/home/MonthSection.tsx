import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import type { LocalDay } from '@/shared/dates/localDay';
import { useProfile } from '@/shared/profile/useProfile';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { poses } from '@/shared/types/photo';

import { HomeRow } from './HomeRow';
import { countLogged } from './measurements';
import { useMonthMeasurements } from './useMeasurements';
import { useMonthPhotos } from './usePhotos';

/** What is logged once a month. */
export function MonthSection({ today }: { today: LocalDay }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: profile } = useProfile();
  const measured = useMonthMeasurements(today);
  const photos = useMonthPhotos(today);

  if (!profile || measured.status === 'loading' || photos.status === 'loading') return null;

  function retry() {
    void measured.reload();
    void photos.reload();
  }

  const chosen = profile.measurements;
  const measuredTotal = chosen?.length ?? 0;
  const measuredCount = countLogged(chosen ?? [], measured.data ?? []);
  const measuredText = chosen
    ? t('month.progress', { count: measuredCount, total: measuredTotal })
    : t('measurements.pending');
  // Hidden when the user chose to measure nothing.
  const showMeasurements = chosen?.length !== 0;

  const photoCount = new Set(photos.data?.map(({ pose }) => pose)).size;
  const photoText = t('month.progress', { count: photoCount, total: poses.length });

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {t('month.title')}
      </Text>
      {measured.status === 'error' || photos.status === 'error' ? (
        <LoadError onRetry={retry} />
      ) : (
        <View style={[styles.group, { backgroundColor: colors.surface }]}>
          {showMeasurements ? (
            <HomeRow
              first
              name={t('measurements.name')}
              icon="body-outline"
              status={measuredText}
              spoken={measuredText}
              saved={measuredCount > 0}
              logged={Boolean(chosen) && measuredCount === measuredTotal}
              onPress={() => router.navigate('/measurements')}
            />
          ) : null}
          <HomeRow
            first={!showMeasurements}
            name={t('photos.name')}
            icon="camera-outline"
            status={photoText}
            spoken={photoText}
            saved={photoCount > 0}
            logged={photoCount === poses.length}
            onPress={() => router.navigate('/photos')}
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
