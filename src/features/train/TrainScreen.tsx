import { useTranslation } from 'react-i18next';

import { EmptyScreen } from '@/shared/components/EmptyScreen';

export function TrainScreen() {
  const { t } = useTranslation();

  return <EmptyScreen title={t('tabs.train')} message={t('train.empty')} />;
}
