import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text } from 'react-native';

import { BackTo } from '@/shared/components/BackTo';
import { Button } from '@/shared/components/Button';
import { DurationInput } from '@/shared/components/DurationInput';
import { Field } from '@/shared/components/Field';
import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import type { ListedExercise } from '@/shared/exercises/exercises';
import { useExercises } from '@/shared/exercises/useExercises';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { type PlanExercise, planLimits } from '@/shared/types/plan';

import { CustomSets } from './CustomSets';
import {
  checkDraft,
  type DraftErrors,
  type ExerciseDraft,
  methods,
  toDraft,
} from './exerciseDraft';
import { putExercise } from './plan';
import { RepsBoxes } from './RepsBoxes';
import { useDraftSession } from './usePlan';

/** How an exercise is counted in a session, to add it or to change it. */
export function PlanExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; session: string; exercise: string }>();
  const { id, session: sessionId, exercise: exerciseId } = params;
  const { status, session, reload, edit } = useDraftSession(id, sessionId);
  const list = useExercises();
  const listed = list.exercises.find((each) => each.id === exerciseId);
  const current = session?.exercises.find((each) => each.exerciseId === exerciseId);

  const ready = status === 'ready' && list.status === 'ready';
  if (ready && !(session && listed)) return <BackTo href={`/plans/${id}`} />;

  const sessionHref = `/plans/${id}/session?session=${sessionId}` as const;

  async function onSave(exercise: PlanExercise) {
    const saved = await edit((latest) => putExercise(latest, sessionId, exercise));
    // Also closes the picker, if it was added from there.
    if (saved) router.dismissTo(sessionHref);
    return saved;
  }

  return (
    <Screen
      title={listed?.name ?? ''}
      backTitle={t('navigation.back')}
      onBack={() => (router.canGoBack() ? router.back() : router.replace(sessionHref))}
    >
      {status === 'error' || list.status === 'error' ? (
        <LoadError onRetry={() => void Promise.all([reload(), list.reload()])} />
      ) : null}
      {ready && listed ? <ExerciseForm listed={listed} current={current} onSave={onSave} /> : null}
    </Screen>
  );
}

type FormProps = {
  listed: ListedExercise;
  /** How it is counted now. Undefined while it is not in the session. */
  current: PlanExercise | undefined;
  onSave: (exercise: PlanExercise) => Promise<boolean>;
};

function ExerciseForm({ listed, current, onSave }: FormProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [draft, setDraft] = useState(() => toDraft(current, listed.timed));
  // It does not change its words while it closes.
  const [saveTitle] = useState(() => t(current ? 'plan.saveExercise' : 'plan.addTo'));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const checked = checkDraft(listed.id, draft);
  const errors: DraftErrors = (showErrors && checked.errors) || {};
  const change = (changes: Partial<ExerciseDraft>) => setDraft((all) => ({ ...all, ...changes }));

  async function submit() {
    if (saving) return;
    setShowErrors(true);
    if (!checked.exercise) return;
    Keyboard.dismiss();
    setSaving(true);
    if (!(await onSave(checked.exercise))) setSaving(false);
  }

  return (
    <>
      {listed.description ? (
        <Text style={[styles.text, { color: colors.textMuted }]}>{listed.description}</Text>
      ) : null}
      <OptionSelector
        label={t('workout.method')}
        options={methods}
        selected={draft.method}
        onSelect={(method) => {
          setShowErrors(false);
          change({ method });
        }}
        names={t('plan.methods', { returnObjects: true })}
      />
      {draft.method === 'custom' ? (
        <CustomSets
          sets={draft.custom}
          onChange={(custom) => change({ custom })}
          invalid={errors.custom ?? []}
        />
      ) : (
        <Field
          label={t('plan.sets')}
          error={errors.sets ? t('plan.errors.sets', { max: planLimits.sets }) : undefined}
        >
          <TextBox
            accessibilityLabel={t('plan.sets')}
            inputMode="numeric"
            value={draft.sets}
            onChangeText={(sets) => change({ sets })}
            invalid={errors.sets}
          />
        </Field>
      )}
      {draft.method === 'classic' ? (
        <Field label={t('plan.reps')} error={errors.reps ? t('plan.errors.reps') : undefined}>
          <RepsBoxes
            value={draft.reps}
            onChange={(reps) => change({ reps })}
            labels={{ from: t('plan.reps'), to: t('plan.upTo') }}
            toPlaceholder={t('plan.optional')}
            invalid={errors.reps}
          />
          <Text style={[styles.small, { color: colors.textMuted }]}>{t('plan.rangeHint')}</Text>
        </Field>
      ) : null}
      {draft.method === 'time' ? (
        <DurationInput
          label={t('plan.perSet')}
          value={draft.time}
          onChange={(time) => setDraft((all) => ({ ...all, time: { ...all.time, ...time } }))}
          error={errors.time ? t('workout.errors.time') : undefined}
        />
      ) : null}
      <Button title={saveTitle} onPress={() => void submit()} />
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
});
