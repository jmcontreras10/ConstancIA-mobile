import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { isLogged, type LogItem } from '@/shared/dailyLogs/logItems';
import { useLanguage } from '@/shared/i18n';
import type { DailyLog } from '@/shared/types/dailyLog';

import { savedText } from './dailyLog';
import { HomeRow } from './HomeRow';

const icons = {
  weight: 'scale-outline',
  sleep: 'moon-outline',
  nutrition: 'nutrition-outline',
  steps: 'footsteps-outline',
} as const;

type Props = { item: LogItem; log: DailyLog | null; first: boolean };

/** Gray with the suggested time until it is logged, then green with the value and a check. */
export function ChecklistRow({ item, log, first }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const router = useRouter();

  const name = t(`log.${item}.name`);
  const time = t(`log.${item}.time`);
  const logged = isLogged(item, log);
  const saved = savedText(item, log, language);

  let missing: string | null = null;
  if (saved && !logged) {
    const key = log?.nutrition?.kcal === undefined ? 'kcalMissing' : 'proteinMissing';
    missing = t(`log.nutrition.${key}`);
  }
  const spoken = saved ? [saved, missing].filter(Boolean).join(' · ') : t('log.pending', { time });

  return (
    <HomeRow
      name={name}
      icon={icons[item]}
      status={saved ?? time}
      saved={saved !== null}
      logged={logged}
      missing={missing}
      spoken={spoken}
      first={first}
      onPress={() => router.navigate({ pathname: '/log/[item]', params: { item } })}
    />
  );
}
