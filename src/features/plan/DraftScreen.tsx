import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Keyboard, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/components/Button';
import { DateInput } from '@/shared/components/DateInput';
import { Field } from '@/shared/components/Field';
import { LinkButton } from '@/shared/components/LinkButton';
import { RemovableRow } from '@/shared/components/RemovableRow';
import { Screen } from '@/shared/components/Screen';
import { TextBox } from '@/shared/components/TextBox';
import { addDays, formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { plansRepo } from '@/shared/repositories/plansRepo';
import { useSave } from '@/shared/repositories/useSave';
import { fontSizes, radii, spacing } from '@/shared/theme/theme';
import { useTheme } from '@/shared/theme/useTheme';
import { planDays, type PlanDraft, planLimits, type PlanSession } from '@/shared/types/plan';

import {
  addSession,
  endsBeforeStart,
  missingIn,
  removeSession,
  startPlan,
  usedSessions,
} from './plan';
import { useEditDraft } from './usePlan';
import { usePlanTexts } from './usePlanTexts';

/** Where the end date starts when it is chosen for the first time. */
const usualDays = 12 * 7;

type Props = { plan: PlanDraft; onBack: () => void };

/** The whole plan while it is created. Every change is saved at once. */
export function DraftScreen({ plan, onBack }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const language = useLanguage();
  const router = useRouter();
  const texts = usePlanTexts();
  const today = useToday();
  const save = useSave();
  const edit = useEditDraft(plan._id);
  // What is on the screen, which never waits for the database.
  const [name, setName] = useState(plan.name ?? '');
  const [startDate, setStartDate] = useState(plan.startDate);
  const [endDate, setEndDate] = useState(plan.estimatedEndDate);

  const start = startDate ?? today;
  const sessions = usedSessions(plan);

  const openSession = (session: string) =>
    router.navigate({ pathname: '/plans/[id]/session', params: { id: plan._id, session } });

  async function onAddSession() {
    let sessionId = '';
    const saved = await edit((latest) => {
      const added = addSession(latest, randomUUID());
      sessionId = added.sessionId;
      return added.plan;
    });
    if (saved) openSession(sessionId);
  }

  const askToRemove = (session: PlanSession) =>
    Alert.alert(
      t('workout.removeTitle', { name: session.name ?? t('plan.untitledSession') }),
      t('plan.removeSession'),
      [
        { text: t('train.cancel'), style: 'cancel' },
        {
          text: t('workout.remove'),
          style: 'destructive',
          onPress: () => void edit((latest) => removeSession(latest, session._id)),
        },
      ],
    );

  const askToDiscard = () =>
    Alert.alert(t('plan.discard'), t('plan.discardMessage'), [
      { text: t('train.cancel'), style: 'cancel' },
      { text: t('plan.discard'), style: 'destructive', onPress: () => void edit(() => null) },
    ]);

  const askToStart = () =>
    save(async () => {
      Keyboard.dismiss();
      const plans = await plansRepo.all();
      const latest = plans.find(({ _id }) => _id === plan._id);
      if (latest?.status !== 'draft') return;
      const day = toLocalDay(new Date());

      const missing = missingIn(latest, day);
      if (missing.length > 0) {
        const lines = missing.map((each) => `• ${t(`plan.missing.${each}`)}`);
        Alert.alert(t('plan.missingTitle'), lines.join('\n'));
        return;
      }
      if (plans.some(({ status }) => status === 'active')) {
        Alert.alert(t('plan.otherActiveTitle'), t('plan.otherActive'));
        return;
      }

      const ready = startPlan(latest, day);
      const summary = t('plan.summary', {
        sessions: t('plan.sessionCount', { count: ready.sessions.length }),
        exercises: t('workout.count', {
          count: ready.sessions.reduce((sum, { exercises }) => sum + exercises.length, 0),
        }),
        start: formatLocalDay(ready.startDate ?? day, language),
        end: formatLocalDay(ready.estimatedEndDate ?? day, language),
      });
      const lock = t(ready.status === 'scheduled' ? 'plan.lockLater' : 'plan.lockNow');
      Alert.alert(t('plan.startPlan'), `${summary}\n\n${lock}`, [
        { text: t('train.cancel'), style: 'cancel' },
        {
          text: t('plan.startPlan'),
          onPress: () =>
            void save(() => plansRepo.changeNext(plan._id, (current) => startPlan(current, day))),
        },
      ]);
    });

  return (
    <Screen
      title={t('plan.new')}
      backTitle={t('plan.plans')}
      onBack={onBack}
      footer={<Button title={t('plan.startPlan')} onPress={() => void askToStart()} />}
    >
      <Field label={t('plan.name')}>
        <TextBox
          accessibilityLabel={t('plan.name')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            void edit((latest) => ({ ...latest, name: text.trim() || undefined }));
          }}
          maxLength={planLimits.name}
          returnKeyType="done"
        />
      </Field>
      <DateInput
        label={t('plan.start')}
        value={start}
        onChange={(day) => {
          setStartDate(day);
          void edit((latest) => ({ ...latest, startDate: day }));
        }}
        min={planDays.min}
        max={planDays.max}
        startOn={start}
      />
      <DateInput
        label={t('plan.estimatedEnd')}
        value={endDate ?? null}
        onChange={(day) => {
          setEndDate(day);
          void edit((latest) => ({ ...latest, estimatedEndDate: day }));
        }}
        // Any day can be chosen, so changing the start later always says what is wrong.
        min={planDays.min}
        max={planDays.max}
        startOn={addDays(start, usualDays)}
        error={endsBeforeStart(start, endDate) ? t('plan.missing.dates') : undefined}
      />

      <View style={styles.sessions}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          {t('plan.sessions')}
        </Text>
        {sessions.length > 0 ? (
          <View style={[styles.group, { backgroundColor: colors.surface }]}>
            {sessions.map((session, index) => {
              const title = session.name ?? t('plan.untitledSession');
              return (
                <RemovableRow
                  key={session._id}
                  divider={index > 0}
                  name={title}
                  details={texts.exerciseCount(session)}
                  onOpen={() => openSession(session._id)}
                  removeLabel={t('workout.removeNamed', { name: title })}
                  onRemove={() => askToRemove(session)}
                />
              );
            })}
          </View>
        ) : (
          <Text style={[styles.text, { color: colors.textMuted }]}>{t('plan.noSessions')}</Text>
        )}
        <LinkButton icon="add" title={t('plan.addSession')} onPress={() => void onAddSession()} />
      </View>

      <View style={styles.discard}>
        <LinkButton destructive title={t('plan.discard')} onPress={askToDiscard} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSizes.body },
  heading: { fontSize: fontSizes.heading, fontWeight: '700' },
  sessions: { gap: spacing.sm },
  group: { borderRadius: radii.md, paddingLeft: spacing.md },
  discard: { alignItems: 'center' },
});
