import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay, formatShortDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { type Photo, type Pose, poses } from '@/shared/types/photo';

import { poseToCompare } from './photos';
import { Stepper } from './Stepper';
import { usePhotos } from './useProgress';

/** Two photos of the same pose, side by side. */
export function CompareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { status, data: photos, reload } = usePhotos();

  return (
    <Screen
      title={t('progress.compare')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress/photos'))}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {photos ? <Comparison photos={photos} /> : null}
    </Screen>
  );
}

function Comparison({ photos }: { photos: Photo[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [pose, setPose] = useState<Pose>(() => poseToCompare(photos));
  const ofPose = photos.filter((photo) => photo.pose === pose);

  return (
    <>
      <OptionSelector
        label={t('progress.comparePose')}
        options={poses}
        selected={pose}
        onSelect={setPose}
        names={{
          front: t('photos.poses.front'),
          side: t('photos.poses.side'),
          back: t('photos.poses.back'),
        }}
      />
      {ofPose.length < 2 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          {t('progress.compareNeeds')}
        </Text>
      ) : (
        // Each pose has its own dates, and starts with the oldest and the most recent.
        <View key={pose} style={styles.sides}>
          <PhotoSide name={t('progress.before')} photos={ofPose} start={0} />
          <PhotoSide name={t('progress.after')} photos={ofPose} start={ofPose.length - 1} />
        </View>
      )}
    </>
  );
}

function PhotoSide({ name, photos, start }: { name: string; photos: Photo[]; start: number }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const [index, setIndex] = useState(start);
  const photo = photos[index];
  const date = formatLocalDay(photo.date, language);
  const label = (action: string) => `${name}: ${action}`;

  return (
    <View style={styles.side}>
      <Image
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${name}, ${date}`}
        source={{ uri: photosRepo.uri(photo) }}
        style={[styles.image, { backgroundColor: colors.surface }]}
      />
      <Stepper
        text={formatShortDay(photo.date, language, true)}
        previousLabel={label(t('progress.previousPhoto'))}
        nextLabel={label(t('progress.nextPhoto'))}
        onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
        onNext={index < photos.length - 1 ? () => setIndex(index + 1) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: fontSizes.body },
  sides: { flexDirection: 'row', gap: spacing.sm },
  side: { flex: 1, gap: spacing.sm },
  image: { width: '100%', aspectRatio: 3 / 4, borderRadius: radii.md },
});
