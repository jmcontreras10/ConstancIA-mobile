import { createInstance } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import { defaultLanguage, type Language } from './languages';
import en from './locales/en.json';
import es from './locales/es.json';
import enExercises from './locales/exercises.en.json';
import esExercises from './locales/exercises.es.json';

export const resources = {
  en: { translation: en, exercises: enExercises },
  es: { translation: es, exercises: esExercises },
} satisfies Record<Language, { translation: typeof en; exercises: typeof enExercises }>;

export const i18n = createInstance();

// The app always starts in English, whatever the phone's language is (SPEC.md, section 11).
void i18n.use(initReactI18next).init({
  resources,
  lng: defaultLanguage,
  fallbackLng: defaultLanguage,
  initAsync: false,
  interpolation: { escapeValue: false },
});

/** The active language. The component updates when it changes. */
export function useLanguage(): Language {
  return useTranslation().i18n.language as Language;
}
