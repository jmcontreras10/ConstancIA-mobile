import { useTranslation } from 'react-i18next';

import { EmptyScreen } from '@/shared/components/EmptyScreen';

export function HomeScreen() {
  const { t } = useTranslation();

  return <EmptyScreen title={t('tabs.home')} message={t('home.empty')} />;
}
