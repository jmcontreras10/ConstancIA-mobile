import { useTranslation } from 'react-i18next';

import { EmptyScreen } from '@/shared/components/EmptyScreen';

export function PlanScreen() {
  const { t } = useTranslation();

  return <EmptyScreen title={t('tabs.plan')} message={t('plan.empty')} />;
}
