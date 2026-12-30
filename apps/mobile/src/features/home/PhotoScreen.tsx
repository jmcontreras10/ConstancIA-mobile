import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Image, StyleSheet } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { formatLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { useSave } from '@/shared/repositories/useSave';
import { radii } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { type Pose, poses } from '@/shared/types/photo';

import { useAddPhoto } from './useAddPhoto';
import { useDayPhotos } from './usePhotos';

export function PhotoScreen() {
  const { pose, day } = useLocalSearchParams<{ pose: string; day?: string }>();
  const known = poses.find((each) => each === pose);

  if (!known || !day) return <Redirect href="/photos" />;
  return <LargePhoto pose={known} day={day} />;
}

/** One photo as large as it fits, to look at it, change it or delete it. */
function LargePhoto({ pose, day }: { pose: Pose; day: LocalDay }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const addPhoto = useAddPhoto();
  const { status, data: photos, reload } = useDayPhotos(day);

  const photo = photos?.find((each) => each.pose === pose);
  const name = t(`photos.poses.${pose}`);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/photos'));

  const askToDelete = () =>
    Alert.alert(t('photos.delete'), t('photos.deleteMessage'), [
      { text: t('photos.cancel'), style: 'cancel' },
      {
        text: t('photos.delete'),
        style: 'destructive',
        onPress: () =>
          void save(() => photosRepo.remove(day, pose)).then((done) => {
            if (done) close();
          }),
      },
    ]);

  return (
    <Screen title={name} subtitle={formatLocalDay(day, language)} onBack={close}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {photo ? (
        <>
          <Image
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('photos.label', { pose: name })}
            source={{ uri: photosRepo.uri(photo) }}
            resizeMode="contain"
            style={[styles.photo, { backgroundColor: colors.surface }]}
          />
          <Button
            secondary
            icon="camera-outline"
            title={t('photos.change')}
            onPress={() => addPhoto(day, pose)}
          />
          <LinkButton
            destructive
            icon="trash-outline"
            title={t('photos.delete')}
            onPress={askToDelete}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 3 / 4, borderRadius: radii.md },
});
