import { useTranslation } from 'react-i18next';

/** What a superset is called. In Spanish it depends on how many exercises it has. */
export function useSupersetName() {
  const { t } = useTranslation();
  return (count: number) =>
    t(count === 2 ? 'superset.two' : count === 3 ? 'superset.three' : 'superset.more');
}
