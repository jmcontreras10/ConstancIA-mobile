import { type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View } from 'react-native';

import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { plannedSets } from '@/shared/plans/plannedSets';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import type { PlanExercise } from '@/shared/types/plan';
import type { Workout, WorkoutExercise } from '@/shared/types/workout';

import { CommentField } from './CommentField';
import { PerSideRow } from './PerSideRow';
import { SavedSets } from './SavedSets';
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

      <PerSideRow exerciseId={exerciseId} perSide={perSide} onToggle={togglePerSide} />

      <SavedSets
        texts={sets.map((set) => texts.set(set, perSide))}
        editing={editing}
        onOpen={openSet}
        onDelete={(index) => void onDelete(index)}
      />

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
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
});
