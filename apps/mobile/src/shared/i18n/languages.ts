export const languageCodes = ['en', 'es'] as const;

export type Language = (typeof languageCodes)[number];

export const defaultLanguage: Language = 'en';

/** Each language is shown by its own name, whichever one is active. */
export const languageNames: Record<Language, string> = { en: 'English', es: 'Español' };
