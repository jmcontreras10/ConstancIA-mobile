import { useTranslation } from 'react-i18next';

import { type Period, periods } from '@/shared/dates/period';

import { OptionSelector } from './OptionSelector';

type Props = { selected: Period; onSelect: (period: Period) => void };

/** Week, month, quarter or year, always ending today. */
export function PeriodSelector({ selected, onSelect }: Props) {
  const { t } = useTranslation();

  return (
    <OptionSelector
      label={t('summary.period')}
      options={periods}
      selected={selected}
      onSelect={onSelect}
      names={{
        week: t('summary.week'),
        month: t('summary.month'),
        quarter: t('summary.quarter'),
        year: t('summary.year'),
      }}
    />
  );
}
