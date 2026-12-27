import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { LoadError } from '@/shared/components/LoadError';
import type { LocalDay } from '@/shared/dates/localDay';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { poses } from '@/shared/types/photo';

import { DayScreen } from './DayScreen';
import { useAddPhoto } from './useAddPhoto';
import { useDayPhotos } from './usePhotos';

export function PhotosScreen() {
  const { t } = useTranslation();
  return <DayScreen title={t('photos.name')}>{(day) => <DayPhotos day={day} />}</DayScreen>;
}

/** The three poses of a day, side by side. */
function DayPhotos({ day }: { day: LocalDay }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const addPhoto = useAddPhoto();
  const { status, data: photos, reload } = useDayPhotos(day);

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;
  return (
    <>
      <View style={styles.row}>
        {poses.map((pose) => {
          const photo = photos.find((each) => each.pose === pose);
          return (
            <Pressable
              key={pose}
              accessibilityRole="button"
              accessibilityLabel={t('photos.label', { pose: t(`photos.poses.${pose}`) })}
              accessibilityValue={{ text: t(photo ? 'photos.saved' : 'photos.missing') }}
              onPress={() =>
                photo
                  ? router.navigate({ pathname: '/photos/[pose]', params: { pose, day } })
                  : addPhoto(day, pose)
              }
              style={({ pressed }) => [styles.pose, pressed && styles.pressed]}
            >
              {photo ? (
                <Image
                  source={{ uri: photosRepo.uri(photo) }}
                  style={[styles.box, { backgroundColor: colors.surface }]}
                />
              ) : (
                <View
                  style={[
                    styles.box,
                    styles.empty,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="add" size={32} color={colors.accent} />
                </View>
              )}
              <Text style={[styles.name, { color: colors.text }]}>{t(`photos.poses.${pose}`)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: colors.textMuted }]}>{t('photos.hint')}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  pose: { flex: 1, gap: spacing.sm },
  pressed: { opacity: 0.6 },
  box: { width: '100%', aspectRatio: 3 / 4, borderRadius: radii.md },
  empty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  name: { textAlign: 'center', fontSize: fontSizes.body, fontWeight: '600' },
  hint: { fontSize: fontSizes.small },
});
