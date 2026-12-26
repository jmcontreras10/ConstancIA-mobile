import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { formatLocalDay, toLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { type Closing, plansRepo } from '@/shared/repositories/plansRepo';
import { useSave } from '@/shared/repositories/useSave';
import type { LockedPlan } from '@/shared/types/plan';

import { copyPlan } from './goals';
import { isBlank } from './plan';

/** What can be done with the active plan: closing it, or preparing the one that replaces it. */
export function useReplacePlan(open: (id: string) => void) {
  const { t } = useTranslation();
  const language = useLanguage();
  const save = useSave();

  const close = (id: string, status: Closing['status']) =>
    save(() => plansRepo.close(id, { status, endDate: toLocalDay(new Date()) }));

  return {
    askToClose: ({ _id, name }: LockedPlan) =>
      Alert.alert(t('plan.closeTitle', { name }), t('plan.closeMessage'), [
        { text: t('plan.closeFinished'), onPress: () => void close(_id, 'finished') },
        {
          text: t('plan.closeCanceled'),
          style: 'destructive',
          onPress: () => void close(_id, 'canceled'),
        },
        { text: t('plan.goBack'), style: 'cancel' },
      ]),

    askToFinish: ({ _id, name }: LockedPlan) =>
      Alert.alert(
        t('plan.finish'),
        t('plan.finishMessage', { name, date: formatLocalDay(toLocalDay(new Date()), language) }),
        [
          { text: t('plan.goBack'), style: 'cancel' },
          { text: t('plan.finish'), onPress: () => void close(_id, 'finished') },
        ],
      ),

    /** Opens a draft like the plan. If there is another next plan, asks what to do with it. */
    change: (plan: LockedPlan) =>
      save(async () => {
        const next = (await plansRepo.all()).find(
          (each) => (each.status === 'draft' || each.status === 'scheduled') && !isBlank(each),
        );
        const create = async () => {
          const draft = copyPlan(plan, await dailyLogsRepo.lastWeight(), randomUUID);
          await plansRepo.replaceNext(draft);
          open(draft._id);
        };
        if (!next) return create();

        const isDraft = next.status === 'draft';
        const name = next.name ?? t('plan.untitled');
        Alert.alert(
          t(isDraft ? 'plan.hasDraft' : 'plan.hasScheduled'),
          t(isDraft ? 'plan.replaceDraft' : 'plan.replaceScheduled', { name }),
          [
            {
              text: t(isDraft ? 'plan.openDraft' : 'plan.openScheduled'),
              onPress: () => open(next._id),
            },
            {
              text: t('plan.replaceNext'),
              style: 'destructive',
              onPress: () => void save(create),
            },
            { text: t('plan.goBack'), style: 'cancel' },
          ],
        );
      }),
  };
}
