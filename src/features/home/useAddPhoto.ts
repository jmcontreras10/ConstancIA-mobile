import {
  type ImagePickerOptions,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import type { LocalDay } from '@/shared/dates/localDay';
import { photosRepo } from '@/shared/repositories/photosRepo';
import { useSave } from '@/shared/repositories/useSave';
import type { Pose } from '@/shared/types/photo';

/** Slightly compressed: it looks the same and takes much less space. */
const options: ImagePickerOptions = { mediaTypes: 'images', quality: 0.8 };

/** Asks for the camera or the gallery, and saves the photo as soon as it is accepted. */
export function useAddPhoto() {
  const { t } = useTranslation();
  const save = useSave();

  return (day: LocalDay, pose: Pose) => {
    const add = (pick: typeof launchCameraAsync) =>
      save(async () => {
        const { assets } = await pick(options);
        if (assets?.[0]) await photosRepo.save(day, pose, assets[0].uri);
      });

    async function fromCamera() {
      const { granted } = await requestCameraPermissionsAsync();
      if (granted) {
        await add(launchCameraAsync);
        return;
      }
      Alert.alert(t('photos.noCamera'), t('photos.noCameraHint'), [
        { text: t('photos.cancel'), style: 'cancel' },
        { text: t('photos.settings'), onPress: () => void Linking.openSettings() },
      ]);
    }

    Alert.alert(
      t(`photos.poses.${pose}`),
      undefined,
      [
        { text: t('photos.camera'), onPress: () => void fromCamera() },
        { text: t('photos.gallery'), onPress: () => void add(launchImageLibraryAsync) },
        { text: t('photos.cancel'), style: 'cancel' },
      ],
      { cancelable: true },
    );
  };
}
