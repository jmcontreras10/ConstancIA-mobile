import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { LoadError } from '@/shared/components/LoadError';
import type { LocalDay } from '@/shared/dates/localDay';
import { useProfile } from '@/shared/profile/useProfile';
import type { Profile } from '@/shared/types/profile';

import { ChooseMeasurements } from './ChooseMeasurementsScreen';
import { DayScreen } from './DayScreen';
import { MeasurementForm } from './MeasurementForm';
import { useMeasurementFormData } from './useMeasurements';

/** The first time it asks what to measure, and from then on it opens the form. */
export function MeasurementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: profile } = useProfile();

  if (!profile) return null;
  if (!profile.measurements) {
    return (
      <ChooseMeasurements
        saved={undefined}
        saveTitle={t('measurements.continue')}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    );
  }
  return (
    <DayScreen title={t('measurements.name')}>
      {(day, onSaved) => <DayEntry profile={profile} day={day} onSaved={onSaved} />}
    </DayScreen>
  );
}

type Props = { profile: Profile; day: LocalDay; onSaved: (removed: boolean) => void };

function DayEntry({ profile, day, onSaved }: Props) {
  const { status, data, reload } = useMeasurementFormData(day);

  if (status === 'error') return <LoadError onRetry={() => void reload()} />;
  if (status !== 'ready') return null;
  return (
    <MeasurementForm
      chosen={profile.measurements ?? []}
      day={day}
      saved={data.saved}
      unitOf={(type) => data.lastUnits[type] ?? profile.preferredUnits.length}
      onSaved={onSaved}
    />
  );
}
