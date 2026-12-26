import { useCallback } from 'react';

import { plansRepo } from '@/shared/repositories/plansRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import { useSave } from '@/shared/repositories/useSave';
import type { PlanDraft } from '@/shared/types/plan';

export function usePlans() {
  return useLiveData(plansRepo.table, plansRepo.all);
}

/** One plan, always up to date. Null when it does not exist. */
export function usePlan(id: string) {
  const read = useCallback(() => plansRepo.get(id), [id]);
  return useLiveData(plansRepo.table, read);
}

/** Saves a change to a draft. Returns whether it worked. A locked plan never changes. */
export function useEditDraft(id: string) {
  const save = useSave();
  return useCallback(
    (edit: (draft: PlanDraft) => PlanDraft | null) =>
      save(() =>
        plansRepo.changeNext(id, (plan) => {
          if (plan.status !== 'draft') throw new Error('The plan is locked');
          return edit(plan);
        }),
      ),
    [id, save],
  );
}

/** A session of a draft, or undefined when there is nothing to edit. */
export function useDraftSession(id: string, sessionId: string) {
  const { status, data: plan, reload } = usePlan(id);
  const draft = plan?.status === 'draft' ? plan : undefined;
  const session = draft?.sessions.find(({ _id }) => _id === sessionId);
  return { status, draft, session, reload, edit: useEditDraft(id) };
}
