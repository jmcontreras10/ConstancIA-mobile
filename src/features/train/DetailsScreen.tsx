import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LoadError } from '@/shared/components/LoadError';
import { PickerInput } from '@/shared/components/PickerInput';
import { Screen } from '@/shared/components/Screen';
import { formatTime, toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Workout } from '@/shared/types/workout';

import { BackTo } from '@/shared/components/BackTo';
import { NameAndNote } from './NameAndNote';
import { durationOf, finishTimeAt } from './summary';
import { useCorrection } from './useCorrection';
import { useFinishedWorkout } from './useWorkout';

/** Corrects the name, the note and the finish time of a finished workout. */
export function DetailsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, data: workout, reload } = useFinishedWorkout(id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/history'));

  if (status === 'ready' && !workout) return <BackTo href="/history" />;

  return (
    <Screen
      title={t(workout && !workout.finishedAt ? 'history.editNoTime' : 'history.edit')}
      onBack={close}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {workout ? <DetailsForm workout={workout} onSaved={close} /> : null}
    </Screen>
  );
}

function DetailsForm({ workout, onSaved }: { workout: Workout; onSaved: () => void }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { colors } = useTheme();
  const { correct } = useCorrection(workout);
  const { startedAt } = workout;
  const [labels, setLabels] = useState({ name: workout.name ?? '', note: workout.note ?? '' });
  const [finishedAt, setFinishedAt] = useState(workout.finishedAt);
  const [error, setError] = useState<string>();

  const minutes = durationOf({ ...workout, finishedAt });
  const nextDay =
    startedAt && finishedAt && toLocalDay(new Date(finishedAt)) > toLocalDay(new Date(startedAt));

  async function onSave() {
    // What was saved stays valid, even if the clock of the phone changed since then.
    if (finishedAt && finishedAt !== workout.finishedAt && new Date(finishedAt) > new Date()) {
      setError(t('history.future'));
      return;
    }
    const saved = await correct((latest) => ({
      ...latest,
      name: labels.name.trim() || undefined,
      note: labels.note.trim() || undefined,
      finishedAt,
    }));
    if (saved) onSaved();
  }

  return (
    <>
      {startedAt && finishedAt ? (
        <>
          <PickerInput
            mode="time"
            label={t('history.finishedAt')}
            text={formatTime(new Date(finishedAt), language)}
            value={new Date(finishedAt)}
            onChange={(clock) => {
              setError(undefined);
              setFinishedAt(finishTimeAt(startedAt, clock).toISOString());
            }}
            error={error}
          />
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {[
              t('result.fromTo', {
                from: formatTime(new Date(startedAt), language),
                to: formatTime(new Date(finishedAt), language),
              }),
              nextDay && t('history.nextDay'),
              minutes !== null && t('result.minutes', { count: minutes }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </>
      ) : null}
      <NameAndNote value={labels} onChange={setLabels} />
      <Button title={t('workout.saveChanges')} onPress={() => void onSave()} />
    </>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: fontSizes.small },
});
