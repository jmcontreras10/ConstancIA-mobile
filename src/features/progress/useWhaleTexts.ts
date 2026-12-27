import { useTranslation } from 'react-i18next';

import type { WhaleProgress } from './training';
import { useReportTexts } from './useReportTexts';

/** How the whale of the month is written. */
export function useWhaleTexts() {
  const { t } = useTranslation();
  const texts = useReportTexts();

  return ({ count, lifted, goal }: WhaleProgress) => {
    const progress = t('progress.whaleOf', {
      // Rounded down, so it never looks reached before it is.
      lifted: texts.whole(Math.floor(lifted.value)),
      goal: texts.load(goal.value, goal.unit),
    });
    return count === 0
      ? { title: progress }
      : {
          title: t('progress.whaleDone', { count }),
          next: t('progress.whaleNext', { progress }),
        };
  };
}
