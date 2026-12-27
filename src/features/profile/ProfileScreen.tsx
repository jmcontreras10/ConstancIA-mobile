import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/Button';
import { Field } from '@/shared/components/Field';
import { OptionSelector } from '@/shared/components/OptionSelector';
import { Screen } from '@/shared/components/Screen';
import { LanguageSelector } from '@/shared/profile/LanguageSelector';
import { ProfileFields } from '@/shared/profile/ProfileFields';
import { useProfile } from '@/shared/profile/useProfile';
import { useProfileForm } from '@/shared/profile/useProfileForm';
import { type NewProfile, profileRepo } from '@/shared/repositories/profileRepo';
import { useSave } from '@/shared/repositories/useSave';
import type { Profile } from '@/shared/types/profile';
import { units } from '@/shared/types/quantity';

export function ProfileScreen() {
  const { t } = useTranslation();
  const { data: profile } = useProfile();

  return (
    <Screen title={t('tabs.profile')}>
      {profile ? <ProfileSettings profile={profile} /> : null}
    </Screen>
  );
}

function ProfileSettings({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const form = useProfileForm(profile);
  const router = useRouter();
  const save = useSave();
  const { preferredUnits } = profile;

  const update = (changes: Partial<NewProfile>) => save(() => profileRepo.update(changes));

  return (
    <>
      <ProfileFields form={form} />
      {form.hasChanges ? (
        <Button title={t('profile.save')} onPress={() => void form.submit(update)} />
      ) : null}
      <LanguageSelector onSelect={(language) => void update({ language })} />
      <Field label={t('profile.weightUnit')}>
        <OptionSelector
          label={t('profile.weightUnit')}
          options={units.weight}
          selected={preferredUnits.weight}
          onSelect={(weight) => void update({ preferredUnits: { ...preferredUnits, weight } })}
        />
      </Field>
      <Field label={t('profile.lengthUnit')}>
        <OptionSelector
          label={t('profile.lengthUnit')}
          options={units.length}
          selected={preferredUnits.length}
          onSelect={(length) => void update({ preferredUnits: { ...preferredUnits, length } })}
        />
      </Field>
      <Field label={t('measurements.title')}>
        <Button
          secondary
          title={t('measurements.choose')}
          onPress={() => router.navigate('/measurements/choose')}
        />
      </Field>
    </>
  );
}
