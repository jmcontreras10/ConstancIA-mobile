import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';

import { byDay } from './photos';
import { usePhotos } from './useProgress';

/** Every progress photo, by date. */
export function GalleryScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();
  const { status, data: photos, reload } = usePhotos();

  return (
    <Screen
      title={t('photos.name')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {photos?.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          {t('progress.toLog.photos')}
        </Text>
      ) : null}
      {photos?.length ? (
        <Button
          secondary
          title={t('progress.compare')}
          onPress={() => router.navigate('/progress/compare')}
        />
      ) : null}
      {byDay(photos ?? []).map(({ day, photos: ofDay }) => (
        <View key={day} style={styles.day}>
          <Text accessibilityRole="header" style={[styles.date, { color: colors.text }]}>
            {formatLocalDay(day, language)}
          </Text>
          <View style={styles.row}>
            {ofDay.map((photo) => {
              const pose = t(`photos.poses.${photo.pose}`);
              return (
                <Pressable
                  key={photo._id}
                  accessibilityRole="button"
                  accessibilityLabel={t('photos.label', { pose })}
                  accessibilityValue={{ text: formatLocalDay(day, language) }}
                  onPress={() =>
                    router.navigate({
                      pathname: '/photos/[pose]',
                      params: { pose: photo.pose, day },
                    })
                  }
                  style={({ pressed }) => [styles.photo, pressed && styles.pressed]}
                >
                  <Image
                    source={{ uri: photosRepo.uri(photo) }}
                    style={[styles.image, { backgroundColor: colors.surface }]}
                  />
                  <Text style={[styles.pose, { color: colors.textMuted }]}>{pose}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: fontSizes.body },
  day: { gap: spacing.sm },
  date: { fontSize: fontSizes.body, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photo: { width: '31%', gap: spacing.xs },
  pressed: { opacity: 0.6 },
  image: { width: '100%', aspectRatio: 3 / 4, borderRadius: radii.md },
  pose: { textAlign: 'center', fontSize: fontSizes.small },
});
