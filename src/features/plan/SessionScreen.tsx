import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { BackTo } from '@/shared/components/BackTo';
import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { RemovableRow } from '@/shared/components/RemovableRow';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import { useExercises } from '@/shared/exercises/useExercises';
import { ExerciseBlocks } from '@/shared/supersets/ExerciseBlocks';
import { radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { planLimits, type PlanSession } from '@/shared/types/plan';

import { removeExercise, renameSession, ungroup } from './plan';
import { useDraftSession } from './usePlan';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';

/** One session of a draft: its name and its exercises. */
export function SessionScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id, session: sessionId } = useLocalSearchParams<{ id: string; session: string }>();
  const { status, session, reload } = useDraftSession(id, sessionId);

  const back = () => (router.canGoBack() ? router.back() : router.replace(`/plans/${id}`));

  if (status === 'ready' && !session) return <BackTo href={`/plans/${id}`} />;

  return (
    <Screen
      title={session?.name ?? t('plan.newSession')}
      backTitle={t('plan.backToPlan')}
      onBack={back}
      // Everything is already saved: it only says that the session is finished.
      footer={<Button title={t('plan.sessionDone')} onPress={back} />}
    >
      {status === 'error' ? <LoadError onRetry={() => void reload()} /> : null}
      {session ? <SessionForm planId={id} session={session} /> : null}
    </Screen>
  );
}

function SessionForm({ planId, session }: { planId: string; session: PlanSession }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = usePlanTexts();
  const { edit } = useDraftSession(planId, session._id);
  const { exercises: listed } = useExercises();
  const [name, setName] = useState(session.name ?? '');
  const params = { id: planId, session: session._id };

  const askToRemove = (exerciseId: string, title: string) =>
    Alert.alert(t('workout.removeTitle', { name: title }), t('plan.removeExercise'), [
      { text: t('train.cancel'), style: 'cancel' },
      {
        text: t('workout.remove'),
        style: 'destructive',
        onPress: () => void edit((latest) => removeExercise(latest, session._id, exerciseId)),
      },
    ]);

  return (
    <>
      <Field label={t('plan.sessionName')}>
        <TextBox
          accessibilityLabel={t('plan.sessionName')}
          value={name}
          placeholder={t('plan.noSessions')}
          onChangeText={(text) => {
            setName(text);
            void edit((latest) => renameSession(latest, session._id, text.trim() || undefined));
          }}
          maxLength={planLimits.name}
          returnKeyType="done"
        />
      </Field>
      <View>
        {session.exercises.length > 0 ? (
          <View style={[styles.group, { backgroundColor: colors.surface }]}>
            <ExerciseBlocks
              items={session.exercises}
              idOf={({ supersetId }) => supersetId}
              action={(supersetId) => (
                <View style={styles.ungroup}>
                  <LinkButton
                    title={t('superset.ungroup')}
                    onPress={() => void edit((latest) => ungroup(latest, session._id, supersetId))}
                  />
                </View>
              )}
              render={(exercise, divider) => {
                const { exerciseId } = exercise;
                const title = listed.find((each) => each.id === exerciseId)?.name ?? '';
                return (
                  <RemovableRow
                    key={exerciseId}
                    divider={divider}
                    name={title}
                    details={texts.exercise(exercise)}
                    onOpen={() =>
                      router.navigate({
                        pathname: '/plans/[id]/exercise',
                        params: { ...params, exercise: exerciseId },
                      })
                    }
                    removeLabel={t('workout.removeNamed', { name: title })}
                    onRemove={() => askToRemove(exerciseId, title)}
                  />
                );
              }}
            />
          </View>
        ) : null}
        <LinkButton
          icon="add"
          title={t('workout.add')}
          onPress={() => router.navigate({ pathname: '/plans/[id]/add', params })}
        />
        {session.exercises.length > 1 ? (
          <LinkButton
            icon="link"
            title={t('superset.group')}
            onPress={() => router.navigate({ pathname: '/plans/[id]/group', params })}
          />
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radii.md, paddingLeft: spacing.md },
  ungroup: { marginRight: spacing.md },
});
