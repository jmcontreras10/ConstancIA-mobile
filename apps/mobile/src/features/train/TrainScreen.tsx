import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { DateInput } from '@/shared/components/DateInput';
import { LinkButton } from '@/shared/components/LinkButton';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';
import { addDays, type LocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useSave } from '@/shared/repositories/useSave';
import { workoutsRepo } from '@/shared/repositories/workoutsRepo';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { oldestLogDay } from '@/shared/types/dailyLog';
import type { LockedPlan } from '@/shared/types/plan';
import type { Workout } from '@/shared/types/workout';

import { suggestSession } from './session';
import { useDiscard } from './useDiscard';
import { useActivePlan } from './useSessions';
import { useWorkout } from './useWorkout';
import { useWorkoutTexts } from './useWorkoutTexts';
import { countSets, finishWorkout } from './workout';

export function TrainScreen() {
  const { t } = useTranslation();
  const { status, data: workout, reload } = useWorkout();
  const active = useActivePlan();
  const router = useRouter();
  // One with no sets has nothing to continue: the next one takes its place.
  const unfinished = workout && countSets(workout) > 0 ? workout : null;

  return (
    <Screen title={t('tabs.train')}>
      {status === 'error' || active.status === 'error' ? (
        <LoadError onRetry={() => void Promise.all([reload(), active.reload()])} />
      ) : null}
      {status === 'ready' && active.status === 'ready' ? (
        unfinished ? (
          <Unfinished workout={unfinished} hasPlan={Boolean(active.plan)} />
        ) : active.plan ? (
          <PlanStart plan={active.plan} last={active.last} />
        ) : (
          <Start />
        )
      ) : null}
      <Button
        secondary
        icon="time-outline"
        title={t('train.history')}
        onPress={() => router.navigate('/history')}
      />
    </Screen>
  );
}

type PlanStartProps = { plan: LockedPlan; last: Record<string, LocalDay> };

/** The sessions of the active plan, with one suggested. A free workout is still possible. */
function PlanStart({ plan, last }: PlanStartProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const today = useToday();
  const texts = useWorkoutTexts();
  const [earlier, setEarlier] = useState<LocalDay | null>(null);
  const suggested = suggestSession(plan.sessions, last);
  const others = plan.sessions.filter((session) => session !== suggested);

  async function start(sessionId?: string) {
    const session = sessionId ? { planId: plan._id, sessionId } : undefined;
    const day = earlier ?? toLocalDay(new Date());
    if (await save(() => workoutsRepo.start(day, () => null, session))) router.navigate('/workout');
  }

  const lastText = (id: string) => {
    const day = last[id];
    return day ? t('train.last', { day: texts.day(day) }) : t('train.neverDone');
  };

  return (
    <>
      {earlier ? (
        <View style={styles.earlier}>
          <DateInput
            label={t('train.earlierDay')}
            value={earlier}
            onChange={setEarlier}
            min={oldestLogDay}
            max={addDays(today, -1)}
            startOn={earlier}
          />
          <View style={styles.center}>
            <LinkButton title={t('train.backToToday')} onPress={() => setEarlier(null)} />
          </View>
        </View>
      ) : null}
      {suggested ? (
        <View style={[styles.suggested, { backgroundColor: colors.surface }]}>
          <View style={styles.texts}>
            <Text style={[styles.small, { color: colors.textMuted }]}>{t('train.suggested')}</Text>
            <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
              {suggested.name}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {lastText(suggested._id)}
            </Text>
          </View>
          <Button
            title={t('train.startSession', { name: suggested.name })}
            onPress={() => void start(suggested._id)}
          />
        </View>
      ) : null}
      {others.length > 0 ? (
        <View style={styles.others}>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
            {t('train.otherSessions')}
          </Text>
          <View style={[styles.list, { backgroundColor: colors.surface }]}>
            {others.map(({ _id, name }, index) => (
              <Pressable
                key={_id}
                accessibilityRole="button"
                accessibilityLabel={name}
                accessibilityValue={{ text: lastText(_id) }}
                onPress={() => void start(_id)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && [styles.divider, { borderColor: colors.border }],
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.texts}>
                  <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
                  <Text style={[styles.small, { color: colors.textMuted }]}>{lastText(_id)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <Button secondary title={t('train.freeWorkout')} onPress={() => void start()} />
      {earlier ? null : (
        <Button
          secondary
          title={t('train.earlier')}
          onPress={() => setEarlier(addDays(today, -1))}
        />
      )}
    </>
  );
}

/** With no active plan, only a free workout. */
function Start() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const today = useToday();
  const [earlier, setEarlier] = useState<LocalDay | null>(null);

  async function start(day: LocalDay) {
    if (await save(() => workoutsRepo.start(day, () => null))) router.navigate('/workout');
  }

  return (
    <>
      <Text style={[styles.text, { color: colors.textMuted }]}>{t('train.intro')}</Text>
      <Button title={t('train.start')} onPress={() => void start(toLocalDay(new Date()))} />
      {earlier ? (
        <View style={styles.earlier}>
          <DateInput
            label={t('train.earlierDay')}
            value={earlier}
            onChange={setEarlier}
            min={oldestLogDay}
            max={addDays(today, -1)}
            startOn={earlier}
          />
          <Button secondary title={t('train.startEarlier')} onPress={() => void start(earlier)} />
        </View>
      ) : (
        <Button
          secondary
          title={t('train.earlier')}
          onPress={() => setEarlier(addDays(today, -1))}
        />
      )}
    </>
  );
}

/** It never gets in the way: it can be closed as it is, without opening it. */
function Unfinished({ workout, hasPlan }: { workout: Workout; hasPlan: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const save = useSave();
  const discard = useDiscard();
  const texts = useWorkoutTexts();

  async function finishAndStart() {
    const now = new Date();
    // With a plan, there is a session to choose first.
    if (hasPlan) {
      await save(() => workoutsRepo.change((current) => finishWorkout(current, now)));
      return;
    }
    const saved = await save(() =>
      workoutsRepo.start(toLocalDay(now), (current) => finishWorkout(current, now)),
    );
    if (saved) router.navigate('/workout');
  }

  return (
    <>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.text }]}>{t('train.unfinished')}</Text>
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {`${texts.day(workout.date)} · ${texts.sets(countSets(workout))}`}
        </Text>
      </View>
      <Button title={t('train.continue')} onPress={() => router.navigate('/workout')} />
      <Button secondary title={t('train.finishAndStart')} onPress={() => void finishAndStart()} />
      <View style={styles.discard}>
        <LinkButton destructive title={t('train.discard')} onPress={discard} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  earlier: { gap: spacing.md },
  card: { gap: spacing.xs, padding: spacing.md, borderRadius: radii.md },
  discard: { alignItems: 'center' },
  center: { alignItems: 'center' },
  small: { fontSize: fontSizes.small },
  suggested: { gap: spacing.md, padding: spacing.md, borderRadius: radii.md },
  texts: { flex: 1, gap: spacing.xs },
  others: { gap: spacing.sm },
  list: { borderRadius: radii.md, paddingHorizontal: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: spacing.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  pressed: { opacity: 0.6 },
  name: { fontSize: fontSizes.body, fontWeight: '600' },
});
