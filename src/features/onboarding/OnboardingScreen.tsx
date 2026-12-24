import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/Button';
import { Screen } from '@/shared/components/Screen';
import { useLanguage } from '@/shared/i18n';
import { LanguageSelector } from '@/shared/profile/LanguageSelector';
import { ProfileFields } from '@/shared/profile/ProfileFields';
import { useProfileForm } from '@/shared/profile/useProfileForm';
import { profileRepo } from '@/shared/repositories/profileRepo';
import { useSave } from '@/shared/repositories/useSave';
import { units } from '@/shared/types/quantity';

/** Nothing is saved until the end. Once it is, the app shows Home instead (app/_layout.tsx). */
export function OnboardingScreen() {
  const { t, i18n } = useTranslation();
  const language = useLanguage();
  const form = useProfileForm(null);
  const save = useSave();

  const onFinish = () =>
    form.submit((values) =>
      save(() =>
        profileRepo.create({
          ...values,
          language,
          preferredUnits: { weight: units.weight[0], length: values.height.unit },
        }),
      ),
    );

  return (
    <Screen title={t('onboarding.title')}>
      <LanguageSelector onSelect={(code) => void i18n.changeLanguage(code)} />
      <ProfileFields form={form} />
      <Button title={t('onboarding.finish')} onPress={() => void onFinish()} />
    </Screen>
  );
}
