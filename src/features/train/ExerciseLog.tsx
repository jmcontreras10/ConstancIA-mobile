import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { plannedSets } from '@/shared/plans/plannedSets';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanExercise } from '@/shared/types/plan';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

import { CommentField } from './CommentField';
import { SetForm, type SetFormHandle } from './SetForm';
import {
  type Method,
  methodOf,
  methods,
  startingMethod,
  startingUnit,
  suggestedSet,
} from './setDraft';
import { useLastTime } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { addSet, editExercise, removeSet, replaceSet } from './workout';

type Props = {
  exerciseId: string;
  /** What is saved of it. Undefined until its first set. */
  done: WorkoutExercise | undefined;
  timed: boolean;
  /** What the plan asks for. */
  planned?: PlanExercise;
  /** The planned exercise it takes the place of. */
  replaces?: string;
  /** The set that is being written. */
  formRef: Ref<SetFormHandle>;
  /** Saves a change to the workout it belongs to. Returns whether it worked. */
  change: (edit: (workout: Workout) => Workout) => Promise<boolean>;
};

/** One exercise of the workout: its saved sets, and the boxes of the next one. */
export function ExerciseLog(props: Props) {
  const { exerciseId, done, timed, planned, replaces, formRef, change } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const texts = useWorkoutTexts();
  const planTexts = usePlanTexts();
  const { status, data, reload } = useLastTime(exerciseId);
  const [editing, setEditing] = useState<number | null>(null);
  // What was chosen before the first set. It is saved with it.
  const [chosen, setChosen] = useState<{ method?: Method; perSide?: boolean }>({});

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;

  const sets = done?.sets ?? [];
  const { last, preferredUnit } = data;
  const asked = planned ? plannedSets(planned) : [];
  const plannedMethod = planned && (planned.method === 'time' ? 'time' : 'reps');
  const started =
    sets.length === 0 && plannedMethod ? plannedMethod : startingMethod(sets, last, timed);
  const method = sets.length > 0 ? started : (chosen.method ?? started);
  const perSide = done?.perSide ?? chosen.perSide ?? last?.perSide ?? false;
  const unit = startingUnit(sets, last, preferredUnit);
  const edited = editing === null ? undefined : sets[editing];

  const askedIn = (index: number) => {
    const set = asked[index];
    return set && t('workout.planned', { plan: planTexts.set(set) });
  };

  function togglePerSide() {
    setChosen((all) => ({ ...all, perSide: !perSide }));
    if (done) void change((latest) => editExercise(latest, exerciseId, { perSide: !perSide }));
  }

  function openSet(index: number) {
    Keyboard.dismiss();
    setEditing(editing === index ? null : index);
  }

  async function onDelete(index: number) {
    if (await change((latest) => removeSet(latest, exerciseId, index))) setEditing(null);
  }

  return (
    <>
      {/* The plan already says it, except for an exercise that is not its own. */}
      {sets.length === 0 && (!planned || replaces) ? (
        <OptionSelector
          label={t('workout.method')}
          options={methods}
          selected={method}
          onSelect={(option) => setChosen((all) => ({ ...all, method: option }))}
          names={t('workout.methods', { returnObjects: true })}
        />
      ) : null}

      <View style={styles.perSide}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('workout.perSide')}
          accessibilityState={{ checked: perSide }}
          onPress={togglePerSide}
          style={styles.checkbox}
        >
          <Ionicons
            name={perSide ? 'checkbox' : 'square-outline'}
            size={24}
            color={perSide ? colors.accent : colors.textMuted}
          />
          <Text style={[styles.text, { color: colors.text }]}>{t('workout.perSide')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('workout.perSideInfo')}
          hitSlop={spacing.sm}
          onPress={() => {
            Keyboard.dismiss();
            router.navigate('/workout/per-side');
          }}
          style={styles.checkbox}
        >
          <Ionicons name="information-circle-outline" size={24} color={colors.accent} />
        </Pressable>
        <View style={styles.history}>
          <LinkButton
            icon="time-outline"
            title={t('workout.history')}
            onPress={() => {
              Keyboard.dismiss();
              router.navigate({
                pathname: '/workout/exercise-history',
                params: { exercise: exerciseId },
              });
            }}
          />
        </View>
      </View>

      {sets.length > 0 ? (
        <View style={[styles.sets, { backgroundColor: colors.surface }]}>
          {sets.map((set, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={t('workout.set', { number: index + 1 })}
              accessibilityValue={{ text: texts.set(set, perSide) }}
              accessibilityState={{ selected: editing === index }}
              onPress={() => openSet(index)}
              style={({ pressed }) => [
                styles.set,
                index > 0 && [styles.divider, { borderColor: colors.border }],
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.number, { color: colors.textMuted }]}>{index + 1}</Text>
              <Text style={[styles.value, { color: colors.text }]}>{texts.set(set, perSide)}</Text>
              <Ionicons
                name={editing === index ? 'pencil' : 'checkmark'}
                size={20}
                color={editing === index ? colors.accent : colors.success}
              />
            </Pressable>
          ))}
        </View>
      ) : null}

      {edited && editing !== null ? (
        <SetForm
          ref={formRef}
          key={`edit-${editing}`}
          title={t('workout.editSet', { number: editing + 1 })}
          planned={askedIn(editing)}
          saveTitle={t('workout.saveChanges')}
          method={methodOf(edited)}
          unit={unit}
          set={edited}
          suggestion={null}
          onSave={async (set) => {
            const saved = await change((latest) => replaceSet(latest, exerciseId, editing, set));
            if (saved) setEditing(null);
            return saved;
          }}
        >
          <View style={styles.actions}>
            <LinkButton title={t('train.cancel')} onPress={() => setEditing(null)} />
            <LinkButton
              destructive
              title={t('workout.deleteSet')}
              onPress={() => void onDelete(editing)}
            />
          </View>
        </SetForm>
      ) : (
        <SetForm
          ref={formRef}
          // A saved set leaves the boxes ready for the next one.
          key={`new-${sets.length}-${method}`}
          title={t('workout.set', { number: sets.length + 1 })}
          planned={askedIn(sets.length)}
          saveTitle={t('workout.saveSet')}
          method={method}
          unit={unit}
          set={null}
          suggestion={suggestedSet(sets, last, method, asked[sets.length])}
          onSave={(set) =>
            change((latest) =>
              addSet(
                latest,
                { exerciseId, perSide, replacesExerciseId: replaces },
                set,
                new Date(),
              ),
            )
          }
        />
      )}

      {done ? (
        <CommentField
          saved={done.comment}
          onSave={(text) => change((latest) => editExercise(latest, exerciseId, { comment: text }))}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  perSide: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  history: { flex: 1, alignItems: 'flex-end' },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  sets: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  set: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  number: { minWidth: 16, fontSize: fontSizes.body },
  value: { flex: 1, fontSize: fontSizes.body, fontWeight: '600' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
});
