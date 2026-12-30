import { useState } from 'react';

import { useLanguage } from '@/shared/i18n';

import {
  checkDraft,
  emptyDraft,
  type ProfileDraft,
  type ProfileValues,
  toDraft,
} from './profileForm';

/** Only the edits that differ from what is saved. */
function realEdits(edits: Partial<ProfileDraft>, saved: ProfileDraft): Partial<ProfileDraft> {
  return Object.fromEntries(
    Object.entries(edits).filter(([key, value]) => value !== saved[key as keyof ProfileDraft]),
  );
}

/**
 * The state of the profile fields, for onboarding (nothing saved yet) and Profile. Fields
 * the user has not touched show what is saved.
 */
export function useProfileForm(savedValues: ProfileValues | null) {
  const language = useLanguage();
  const [edits, setEdits] = useState<Partial<ProfileDraft>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(savedValues);

  const saved = savedValues ? toDraft(savedValues, language) : emptyDraft;

  // Once an edit is saved, the field goes back to following the saved value.
  if (savedValues !== lastSaved) {
    setLastSaved(savedValues);
    setEdits(realEdits(edits, saved));
  }

  const draft = { ...saved, ...edits };
  const checked = checkDraft(draft);

  /** Saves if everything is right. If not, shows what is missing. */
  async function submit(save: (values: ProfileValues) => Promise<boolean>) {
    if (saving) return;
    if (!checked.values) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setSaving(true);
    // Shown as it will be saved, without extra spaces or a loose comma.
    setEdits(realEdits(toDraft(checked.values, language), saved));
    await save(checked.values);
    setSaving(false);
  }

  return {
    draft,
    errors: (showErrors && checked.errors) || {},
    hasChanges: Object.keys(realEdits(edits, saved)).length > 0,
    edit: (changes: Partial<ProfileDraft>) => setEdits((current) => ({ ...current, ...changes })),
    submit,
  };
}

export type ProfileForm = ReturnType<typeof useProfileForm>;
