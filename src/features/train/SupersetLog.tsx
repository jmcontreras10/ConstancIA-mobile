import { randomUUID } from 'expo-crypto';
import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { LinkButton } from '@/shared/components/LinkButton';
import { plannedSets } from '@/shared/plans/plannedSets';
import { fontSizes } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import type { Workout } from '@/shared/types/workout';

import { SavedSets } from './SavedSets';
import type { SetFormHandle } from './SetForm';
import { indexIn, type RoundEntry, roundsOf, saveRound } from './superset';
import {
  SupersetExercise,
  type SupersetExerciseHandle,
  type SupersetMember,
} from './SupersetExercise';
import { useWorkoutTexts } from './useWorkoutTexts';

type Props = {
  members: SupersetMember[];
  /** Whether it follows a plan, which already knows the superset. */
  fromPlan: boolean;
  /** What is being written. */
  formRef: Ref<SetFormHandle>;
  change: (edit: (workout: Workout) => Workout) => Promise<boolean>;
  onReplace: (exerciseId: string) => void;
  onSkip: (exerciseId: string) => void;
  /** Before the first set of a free workout, the group can still change. */
  onAdd: () => void;
  onTakeOut: (exerciseId: string) => void;
};

/** A superset: each set is saved for every exercise at once. */
export function SupersetLog(props: Props) {
  const { members, fromPlan, formRef, change, onReplace, onSkip, onAdd, onTakeOut } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const texts = useWorkoutTexts();
  const rows = useRef(new Map<string, SupersetExerciseHandle>());
  const [editing, setEditing] = useState<number | null>(null);
  // Who was left out or put back by hand, in each round.
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const rounds = roundsOf(members.flatMap(({ done }) => done ?? []));
  const edited = editing === null ? undefined : rounds[editing];
  const round = edited ?? (rounds.at(-1) ?? 0) + 1;
  const number = (edited === undefined ? rounds.length : rounds.indexOf(edited)) + 1;
  const total = Math.max(
    0,
    ...members.map(({ planned }) => (planned ? plannedSets(planned).length : 0)),
  );
  const roundKey = `${edited === undefined ? 'new' : 'edit'}-${round}`;

  // One with all its planned sets done waits for the others, unless none has any left.
  const hasMore = ({ planned, done }: SupersetMember) =>
    !planned || (done?.sets.length ?? 0) < plannedSets(planned).length;
  const someHasMore = members.some(hasMore);
  const isIncluded = (member: SupersetMember) =>
    chosen[`${roundKey}-${member.exerciseId}`] ??
    (edited === undefined ? !someHasMore || hasMore(member) : indexIn(member.done, edited) >= 0);
  const included = members.filter(isIncluded);

  /** Saves the round, or only the exercises where something was written. */
  async function submit(onlyWritten = false) {
    if (saving) return false;
    const entries: RoundEntry[] = [];
    let valid = true;
    for (const { exerciseId, replaces } of included) {
      const row = rows.current.get(exerciseId);
      if (onlyWritten && !row?.isWritten()) continue;
      const read = row?.read();
      if (read) entries.push({ exerciseId, replacesExerciseId: replaces, ...read });
      else valid = false;
    }
    if (!valid) return false;
    if (edited !== undefined && !onlyWritten) {
      for (const member of members) {
        if (member.done && !isIncluded(member)) {
          const { exerciseId, perSide } = member.done;
          entries.push({ exerciseId, perSide, set: null });
        }
      }
    }
    if (entries.length === 0) return true;
    Keyboard.dismiss();
    setSaving(true);
    const saved = await save(entries);
    setSaving(false);
    return saved;
  }

  async function save(entries: RoundEntry[], saveIn = round) {
    const id = members.find(({ done }) => done?.supersetId)?.done?.supersetId ?? randomUUID();
    const saved = await change((latest) =>
      saveRound(latest, saveIn, entries, new Date(), fromPlan ? undefined : id),
    );
    if (saved) stopEditing();
    return saved;
  }

  const removeRound = (removed: number) =>
    save(
      members.flatMap(({ done }) =>
        done ? { exerciseId: done.exerciseId, perSide: done.perSide, set: null } : [],
      ),
      removed,
    );

  function stopEditing() {
    setEditing(null);
    setChosen({});
  }

  function openRound(index: number) {
    Keyboard.dismiss();
    setChosen({});
    setEditing(editing === index ? null : index);
  }

  useImperativeHandle(formRef, () => ({ saveWritten: () => submit(true) }));

  const doneIn = (index: number) =>
    members.flatMap(({ name, done }) => {
      const set = done?.sets[indexIn(done, rounds[index] ?? 0)];
      return done && set ? [{ name, text: texts.set(set, done.perSide) }] : [];
    });

  return (
    <>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t(edited === undefined ? 'workout.set' : 'workout.editSet', { number })}
        </Text>
        {number <= total ? (
          <Text style={[styles.text, { color: colors.textMuted }]}>
            {t('superset.total', { total })}
          </Text>
        ) : null}
      </View>

      {members.map((member) => {
        const { exerciseId, replaces, planned, done } = member;
        const isIn = isIncluded(member);
        const index = edited === undefined ? -1 : indexIn(done, edited);
        return (
          <SupersetExercise
            key={exerciseId}
            ref={(row) => {
              if (row) rows.current.set(exerciseId, row);
              else rows.current.delete(exerciseId);
            }}
            member={member}
            round={roundKey}
            editing={index < 0 ? null : index}
            included={isIn}
            onInclude={
              isIn && included.length === 1
                ? undefined
                : () => setChosen((all) => ({ ...all, [`${roundKey}-${exerciseId}`]: !isIn }))
            }
            change={change}
          >
            {planned && !done && !replaces ? (
              <>
                <LinkButton title={t('workout.replace')} onPress={() => onReplace(exerciseId)} />
                <LinkButton title={t('workout.skip')} onPress={() => onSkip(exerciseId)} />
              </>
            ) : null}
            {!fromPlan && rounds.length === 0 ? (
              <LinkButton title={t('superset.takeOut')} onPress={() => onTakeOut(exerciseId)} />
            ) : null}
          </SupersetExercise>
        );
      })}

      <View>
        <Button
          title={
            edited === undefined ? t('superset.saveSet', { number }) : t('workout.saveChanges')
          }
          onPress={() => void submit()}
        />
        {edited !== undefined ? (
          <View style={styles.actions}>
            <LinkButton title={t('train.cancel')} onPress={stopEditing} />
            <LinkButton
              destructive
              title={t('workout.deleteSet')}
              onPress={() => void removeRound(round)}
            />
          </View>
        ) : null}
        {!fromPlan && rounds.length === 0 ? (
          <LinkButton icon="add" title={t('superset.addAnother')} onPress={onAdd} />
        ) : null}
      </View>

      <SavedSets
        texts={rounds.map((_, index) =>
          doneIn(index)
            .map(({ name, text }) => `${name} ${text}`)
            .join('. '),
        )}
        editing={editing}
        onOpen={openRound}
        onDelete={(index) => void removeRound(rounds[index] ?? 0)}
        deleteMessage={t('superset.deleteMessage')}
        render={(index) =>
          doneIn(index).map(({ name, text }) => (
            <View key={name}>
              <Text style={[styles.small, { color: colors.textMuted }]}>{name}</Text>
              <Text style={[styles.value, { color: colors.text }]}>{text}</Text>
            </View>
          ))
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontSize: fontSizes.heading, fontWeight: '700' },
  text: { fontSize: fontSizes.body },
  small: { fontSize: fontSizes.small },
  value: { fontSize: fontSizes.body, fontWeight: '600' },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
});
