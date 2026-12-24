import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import es from './locales/es.json';

/** Each language is shown by its own name, whichever one is active. */
export const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
] as const;

export type Language = (typeof languages)[number]['code'];

export const defaultLanguage: Language = 'en';

export const resources = {
  en: { translation: en },
  es: { translation: es },
} satisfies Record<Language, { translation: typeof en }>;

export const i18n = createInstance();

// The app always starts in English, whatever the phone's language is (SPEC.md, section 11).
void i18n.use(initReactI18next).init({
  resources,
  lng: defaultLanguage,
  fallbackLng: defaultLanguage,
  initAsync: false,
  interpolation: { escapeValue: false },
});
