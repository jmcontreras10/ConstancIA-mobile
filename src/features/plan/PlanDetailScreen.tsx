import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { BackTo } from '@/shared/components/BackTo';
import { LoadError } from '@/shared/components/LoadError';
import { Screen } from '@/shared/components/Screen';

import { DraftScreen } from './DraftScreen';
import { LockedPlanScreen } from './LockedPlanScreen';
import { usePlan } from './usePlan';

/** A plan: to build it while it is a draft, and only to read it once it is locked. */
export function PlanDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, data: plan, reload } = usePlan(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/plan'));

  if (status === 'error') {
    return (
      <Screen title={t('tabs.plan')} onBack={back}>
        <LoadError onRetry={() => void reload()} />
      </Screen>
    );
  }
  if (status !== 'ready') return null;
  if (!plan) return <BackTo href="/plan" />;
  return plan.status === 'draft' ? (
    <DraftScreen plan={plan} onBack={back} />
  ) : (
    <LockedPlanScreen plan={plan} onBack={back} />
  );
}
