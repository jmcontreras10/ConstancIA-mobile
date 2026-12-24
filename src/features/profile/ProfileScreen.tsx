import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/components/Screen';

import { LanguageSelector } from './LanguageSelector';

export function ProfileScreen() {
  const { t } = useTranslation();

  return (
    <Screen title={t('tabs.profile')}>
      <LanguageSelector />
    </Screen>
  );
}
