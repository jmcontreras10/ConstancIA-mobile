import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/shared/i18n';
import type { Weight } from '@/shared/types/quantity';
import type { WorkoutSet } from '@/shared/types/workout';

import {
  checkSet,
  type Method,
  type SetDraft,
  type SetField,
  toDraft,
  weightLimitText,
} from './setDraft';

type Options = {
  method: Method;
  /** The unit a weight starts in. */
  unit: Weight['unit'];
  /** The set being corrected, or null for a new one. */
  set: WorkoutSet | null;
  /** Shown in gray, and saved when its box is left empty. */
  suggestion: WorkoutSet | null;
};

/** What is being written in the boxes of a set. */
export function useSetDraft({ method, unit, set, suggestion }: Options) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [draft, setDraft] = useState(() => toDraft(set, unit, language));
  const [showErrors, setShowErrors] = useState(false);
  const checked = checkSet(method, draft, suggestion);

  return {
    draft,
    gray: toDraft(suggestion, unit, language),
    edit: (changes: Partial<SetDraft>) => setDraft((all) => ({ ...all, ...changes })),
    errorOf: (field: SetField) =>
      showErrors && checked.errors?.includes(field)
        ? t(`workout.errors.${field}`, {
            max: weightLimitText(draft.unit, language),
            unit: draft.unit,
          })
        : undefined,
    /** The set to save, or null after showing what is wrong with it. */
    check(): WorkoutSet | null {
      if (!checked.set) setShowErrors(true);
      return checked.set;
    },
    isWritten() {
      const start = toDraft(set, unit, language);
      const fields = ['weight', 'reps', 'minutes', 'seconds'] as const;
      return fields.some((field) => draft[field] !== start[field]);
    },
  };
}
