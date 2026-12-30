import { useTranslation } from 'react-i18next';
import { Alert, type AlertButton, Keyboard } from 'react-native';

import { formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { type Closing, plansRepo } from '@/shared/repositories/plansRepo';
import { useSave } from '@/shared/repositories/useSave';
import type { LockedPlan, PlanDraft } from '@/shared/types/plan';

import { closeNow, finishDay, missingIn, overlaps, startPlan } from './plan';

/** Starts a draft: says what is missing, asks what to do with the active plan, and confirms. */
export function useStartPlan(id: string) {
  const { t } = useTranslation();
  const language = useLanguage();
  const save = useSave();
  const written = (day: string) => formatLocalDay(day, language);

  function confirm(draft: PlanDraft, today: string, active?: LockedPlan, how?: Closing['status']) {
    const ready = startPlan(draft, today) as LockedPlan;
    const start = ready.startDate;
    const scheduled = ready.status === 'scheduled';
    const lines = [
      t('plan.summary', {
        sessions: t('plan.sessionCount', { count: ready.sessions.length }),
        exercises: t('workout.count', {
          count: ready.sessions.reduce((sum, { exercises }) => sum + exercises.length, 0),
        }),
        start: written(start),
        end: written(ready.estimatedEndDate),
      }),
    ];
    if (active && how === 'finished')
      lines.push(
        t('plan.currentFinished', {
          name: active.name,
          date: written(finishDay(active, start) ?? start),
        }),
      );
    if (active && how === 'canceled') {
      const gap = scheduled ? ` ${t('plan.noActiveUntil', { date: written(start) })}` : '';
      lines.push(t('plan.currentCanceled', { name: active.name }) + gap);
    }
    lines.push(scheduled ? t('plan.lockLater', { date: written(start) }) : t('plan.lockNow'));

    Alert.alert(t('plan.startPlan'), lines.join('\n\n'), [
      { text: t('plan.goBack'), style: 'cancel' },
      {
        text: t('plan.startPlan'),
        onPress: () =>
          void save(() =>
            plansRepo.startNext(
              id,
              (latest) => startPlan(latest, today),
              how && closeNow(how, start, today),
            ),
          ),
      },
    ]);
  }

  return () =>
    save(async () => {
      Keyboard.dismiss();
      const plans = await plansRepo.all();
      const draft = plans.find(({ _id }) => _id === id);
      if (draft?.status !== 'draft') return;
      const today = toLocalDay(new Date());

      const missing = missingIn(draft, today);
      if (missing.length > 0) {
        const lines = missing.map((each) => `• ${t(`plan.missing.${each}`)}`);
        Alert.alert(t('plan.missingTitle'), lines.join('\n'));
        return;
      }

      const active = plans.find((plan): plan is LockedPlan => plan.status === 'active');
      if (!active) return confirm(draft, today);
      const start = draft.startDate ?? today;
      if (!overlaps(active, start)) return confirm(draft, today, active, 'finished');

      const finish = finishDay(active, start);
      const buttons: AlertButton[] = [
        {
          text: t('plan.cancelCurrent'),
          style: 'destructive',
          onPress: () => confirm(draft, today, active, 'canceled'),
        },
        { text: t('plan.goBack'), style: 'cancel' },
      ];
      if (finish)
        buttons.unshift({
          text: t('plan.finishCurrent', { date: written(finish) }),
          onPress: () => confirm(draft, today, active, 'finished'),
        });
      Alert.alert(
        t('plan.overlapTitle', { name: active.name }),
        t('plan.overlap', {
          name: active.name,
          end: written(active.estimatedEndDate),
          start: written(start),
        }),
        buttons,
      );
    });
}
