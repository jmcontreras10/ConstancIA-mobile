import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { OptionSelector } from '@/shared/components/OptionSelector';
import { PeriodSelector } from '@/shared/components/PeriodSelector';
import { Screen } from '@/shared/components/Screen';
import type { Period } from '@/shared/dates/period';
import { useToday } from '@/shared/dates/useToday';
import { useProfile } from '@/shared/profile/useProfile';
import { spacing } from '@/shared/theme/theme';

import { BodyCards } from './BodyCards';
import { TrainingCards } from './TrainingCards';

const sections = ['body', 'training'] as const;

export function ProgressScreen() {
  const { t } = useTranslation();
  const today = useToday();
  const [section, setSection] = useState<(typeof sections)[number]>('body');
  const [period, setPeriod] = useState<Period>('month');
  const { data: profile } = useProfile();
  const Cards = section === 'body' ? BodyCards : TrainingCards;

  return (
    <Screen title={t('tabs.progress')}>
      <View style={styles.selectors}>
        <OptionSelector
          label={t('progress.section')}
          options={sections}
          selected={section}
          onSelect={setSection}
          names={{ body: t('progress.body'), training: t('progress.training') }}
        />
        <PeriodSelector selected={period} onSelect={setPeriod} />
      </View>
      {profile ? (
        <View style={styles.cards}>
          <Cards profile={profile} period={period} today={today} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  selectors: { gap: spacing.sm },
  cards: { gap: spacing.sm },
});
