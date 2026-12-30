import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { ChipSelector } from '@/shared/components/ChipSelector';
import { Field } from '@/shared/components/Field';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import type { ListedExercise } from '@/shared/exercises/exercises';
import { useExercises } from '@/shared/exercises/useExercises';
import { exercisesRepo } from '@/shared/repositories/exercisesRepo';
import { useSave } from '@/shared/repositories/useSave';
import { spacing } from '@/shared/theme/theme';
import { type Catalog, type Exercise, exerciseLimits, muscleGroups } from '@/shared/types/exercise';

import { checkDraft, type ExerciseDraft, toDraft } from './exerciseForm';

/** Creates an exercise, or edits one the user created when it is opened with its id. */
export function ExerciseFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id, name, group } = useLocalSearchParams<{
    id?: string;
    name?: string;
    group?: string;
  }>();
  const { status, catalog, own, exercises, reload } = useExercises();
  const editing = own.find((exercise) => exercise._id === id);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // The exercises of the catalog cannot be edited, not even by opening this address.
  if (status === 'ready' && id && !editing) return <Redirect href="/" />;

  return (
    <Screen title={t(id ? 'exercises.editTitle' : 'exercises.new')} onBack={close}>
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {status === 'ready' && catalog ? (
        <ExerciseForm
          editing={editing}
          start={{ name, group }}
          catalog={catalog}
          own={own}
          exercises={exercises}
          onSaved={close}
        />
      ) : null}
    </Screen>
  );
}

type FormProps = {
  editing: Exercise | undefined;
  start: { name?: string; group?: string };
  catalog: Catalog;
  own: Exercise[];
  exercises: ListedExercise[];
  onSaved: () => void;
};

function ExerciseForm({ editing, start, catalog, own, exercises, onSaved }: FormProps) {
  const { t } = useTranslation();
  const save = useSave();
  const [draft, setDraft] = useState(() => toDraft(editing, start));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const { values, errors, valid } = checkDraft(draft, catalog, own, editing?._id);
  const edit = (changes: Partial<ExerciseDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  function nameError() {
    if (!showErrors || saving || !errors.name) return undefined;
    if (errors.name === 'empty') return t('exercises.errors.name');
    const { takenBy } = errors.name;
    const name = exercises.find(({ id }) => id === takenBy)?.name;
    return t('exercises.errors.taken', { name });
  }
  const linkError = showErrors && errors.link ? t('exercises.errors.link') : undefined;

  async function onSave() {
    if (saving) return;
    setShowErrors(true);
    if (!valid) return;
    setSaving(true);
    const saved = await save(() => exercisesRepo.save(values, editing?._id));
    if (saved) onSaved();
    else setSaving(false);
  }

  return (
    <View style={styles.form}>
      <Field label={t('exercises.fields.name')} error={nameError()}>
        <TextBox
          accessibilityLabel={t('exercises.fields.name')}
          value={draft.name}
          onChangeText={(name) => edit({ name })}
          maxLength={exerciseLimits.name}
          invalid={Boolean(nameError())}
        />
      </Field>
      <Field label={t('exercises.fields.muscleGroup')}>
        <ChipSelector
          wrap
          label={t('exercises.fields.muscleGroup')}
          options={muscleGroups}
          selected={draft.muscleGroup}
          onSelect={(muscleGroup) => edit({ muscleGroup })}
          names={t('exercises.groups', { returnObjects: true })}
          noneName={t('exercises.noGroup')}
        />
      </Field>
      <Field label={t('exercises.fields.description')}>
        <TextBox
          multiline
          accessibilityLabel={t('exercises.fields.description')}
          value={draft.description}
          onChangeText={(description) => edit({ description })}
          maxLength={exerciseLimits.description}
        />
      </Field>
      <Field label={t('exercises.fields.link')} error={linkError}>
        <TextBox
          accessibilityLabel={t('exercises.fields.link')}
          value={draft.link}
          onChangeText={(link) => edit({ link })}
          maxLength={exerciseLimits.link}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect={false}
          invalid={Boolean(linkError)}
        />
      </Field>
      <Button title={t('exercises.save')} onPress={() => void onSave()} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
