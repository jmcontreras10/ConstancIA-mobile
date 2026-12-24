import { useTranslation } from 'react-i18next';

import { EmptyScreen } from '@/shared/components/EmptyScreen';

export function ProgressScreen() {
  const { t } = useTranslation();

  return <EmptyScreen title={t('tabs.progress')} message={t('progress.empty')} />;
}
