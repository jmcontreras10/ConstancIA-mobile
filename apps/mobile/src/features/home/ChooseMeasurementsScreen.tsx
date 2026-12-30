import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/shared/components/Button';
import { CheckboxList } from '@/shared/components/CheckboxList';
import { Screen } from '@/shared/components/Screen';
import { useProfile } from '@/shared/profile/useProfile';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { type MeasurementType, measurementTypes } from '@/shared/types/measurement';

import { suggestedMeasurements } from './measurements';

/** Changes what to measure, from the form or from Profile. */
export function ChooseMeasurementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: profile } = useProfile();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!profile) return null;
  return (
    <ChooseMeasurements
      saved={profile.measurements}
      saveTitle={t('log.save')}
      onBack={close}
      onSaved={close}
    />
  );
}

type Props = {
  /** Undefined the first time. */
  saved: MeasurementType[] | undefined;
  saveTitle: string;
  onBack: () => void;
  onSaved?: () => void;
};

export function ChooseMeasurements({ saved, saveTitle, onBack, onSaved }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const save = useSave();
  const [chosen, setChosen] = useState(saved ?? suggestedMeasurements);

  async function onSave() {
    const measurements = measurementTypes.filter((type) => chosen.includes(type));
    if (await save(() => profileRepo.update({ measurements }))) onSaved?.();
  }

  return (
    <Screen
      title={t('measurements.choose')}
      onBack={onBack}
      footer={<Button title={saveTitle} onPress={() => void onSave()} />}
    >
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('measurements.chooseHint')}</Text>
      <CheckboxList
        items={measurementTypes.map((type) => ({
          id: type,
          name: t(`measurements.types.${type}`),
          details: t(`measurements.shows.${type}`),
        }))}
        chosen={chosen}
        onChange={setChosen}
      />
      {chosen.length === 0 ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{t('measurements.noneHint')}</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ text: { fontSize: fontSizes.body } });
