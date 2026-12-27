import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, type Ref, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { plannedSets } from '@/shared/plans/plannedSets';
import { usePlanTexts } from '@/shared/plans/usePlanTexts';
import { fontSizes, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { PlanExercise } from '@/shared/types/plan';
import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import { CommentField } from './CommentField';
import { PerSideRow } from './PerSideRow';
import { SetBoxes } from './SetBoxes';
import {
  type Method,
  methodOf,
  methods,
  startingMethod,
  startingUnit,
  suggestedSet,
} from './setDraft';
import type { Member } from './superset';
import { useSetDraft } from './useSetDraft';
import { useLastTime } from './useWorkout';
import { editExercise } from './workout';

export type SupersetMember = Member & {
  name: string;
  timed: boolean;
  /** What the plan asks for. */
  planned?: PlanExercise;
  /** What is saved of it. Undefined until its first set. */
  done?: WorkoutExercise;
  /** "Instead of…", for one that takes the place of another. */
  note?: string;
};

/** To save what is written from outside of its boxes. */
export type SupersetExerciseHandle = {
  isWritten: () => boolean;
  /** The set to save, or null after showing what is wrong with it. */
  read: () => { set: WorkoutSet; perSide: boolean } | null;
};

type Props = {
  ref: Ref<SupersetExerciseHandle>;
  member: SupersetMember;
  /** Changes with the round, to start with clean boxes. */
  round: string;
  /** Which of its saved sets is being corrected. Null for a new one. */
  editing: number | null;
  /** False when it is left out of this round. */
  included: boolean;
  /** Leaves it out, or puts it back. Undefined when it is the only one left. */
  onInclude?: () => void;
  change: (edit: (workout: Workout) => Workout) => Promise<boolean>;
  /** More actions: replace, skip or take out of the group. */
  children?: ReactNode;
};

/** One exercise of a superset: the boxes of its set, and its options. */
export function SupersetExercise(props: Props) {
  const { ref, member, round, editing, included, onInclude, change, children } = props;
  const { exerciseId, name, timed, planned, replaces, done, note } = member;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const planTexts = usePlanTexts();
  const { status, data, reload } = useLastTime(exerciseId);
  const [open, setOpen] = useState(false);
  // What was chosen before the first set. It is saved with it.
  const [chosen, setChosen] = useState<{ method?: Method; perSide?: boolean }>({});
  const boxes = useRef<BoxesHandle>(null);

  const last = data?.last ?? null;
  const perSide = done?.perSide ?? chosen.perSide ?? last?.perSide ?? false;

  useImperativeHandle(ref, () => ({
    isWritten: () => boxes.current?.isWritten() ?? false,
    read() {
      const set = boxes.current?.check();
      return set ? { set, perSide } : null;
    },
  }));

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;

  const sets = done?.sets ?? [];
  const asked = planned ? plannedSets(planned) : [];
  const ask = asked[editing ?? sets.length];
  const edited = editing === null ? undefined : sets[editing];
  const plannedMethod = planned && (planned.method === 'time' ? 'time' : 'reps');
  const started =
    sets.length === 0 && plannedMethod ? plannedMethod : startingMethod(sets, last, timed);
  const method = edited ? methodOf(edited) : sets.length > 0 ? started : (chosen.method ?? started);

  function togglePerSide() {
    setChosen((all) => ({ ...all, perSide: !perSide }));
    if (done) void change((latest) => editExercise(latest, exerciseId, { perSide: !perSide }));
  }

  const details = [note, perSide && t('workout.perSide')].filter(Boolean).join(' · ');

  return (
    <View style={styles.exercise}>
      <View style={styles.header}>
        <View style={styles.texts}>
          <Text style={[styles.name, { color: included ? colors.text : colors.textMuted }]}>
            {name}
          </Text>
          {details ? (
            <Text style={[styles.small, { color: colors.textMuted }]}>{details}</Text>
          ) : null}
        </View>
        {ask && included ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {t('workout.planned', { plan: planTexts.set(ask) })}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('superset.options', { name })}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [styles.options, pressed && styles.pressed]}
        >
          <Ionicons
            name={open ? 'chevron-up' : 'ellipsis-horizontal'}
            size={22}
            color={colors.accent}
          />
        </Pressable>
      </View>

      {included ? (
        <Boxes
          key={`${round}-${method}`}
          ref={boxes}
          name={name}
          method={method}
          unit={startingUnit(sets, last, data.preferredUnit)}
          set={edited ?? null}
          suggestion={edited ? null : suggestedSet(sets, last, method, ask)}
        />
      ) : (
        <View style={styles.leftOut}>
          <Text style={[styles.leftOutText, { color: colors.textMuted }]}>
            {t('superset.leftOut')}
          </Text>
          <LinkButton title={t('superset.include')} onPress={() => onInclude?.()} />
        </View>
      )}

      {open ? (
        <View style={[styles.panel, { borderColor: colors.border }]}>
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
          {done ? (
            <CommentField
              saved={done.comment}
              onSave={(text) =>
                change((latest) => editExercise(latest, exerciseId, { comment: text }))
              }
            />
          ) : null}
          {included && onInclude ? (
            <LinkButton
              title={t('superset.leaveOut')}
              onPress={() => {
                setOpen(false);
                onInclude();
              }}
            />
          ) : null}
          {children}
        </View>
      ) : null}
    </View>
  );
}

type BoxesHandle = { isWritten: () => boolean; check: () => WorkoutSet | null };

type BoxesProps = Parameters<typeof useSetDraft>[0] & { ref: Ref<BoxesHandle>; name: string };

function Boxes({ ref, name, ...options }: BoxesProps) {
  const boxes = useSetDraft(options);
  useImperativeHandle(ref, () => ({ isWritten: boxes.isWritten, check: boxes.check }));
  return <SetBoxes method={options.method} boxes={boxes} exercise={name} />;
}

const styles = StyleSheet.create({
  exercise: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  texts: { flex: 1 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
  small: { fontSize: fontSizes.small },
  options: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  leftOut: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  leftOutText: { flex: 1, fontSize: fontSizes.body },
  panel: { gap: spacing.sm, paddingLeft: spacing.md, borderLeftWidth: 1 },
});
