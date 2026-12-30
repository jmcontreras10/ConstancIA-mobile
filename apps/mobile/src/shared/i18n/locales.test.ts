import { resources } from '@/shared/i18n';

/** Every key with text, such as "tabs.home". */
function textKeys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null
      ? textKeys(child, `${prefix}${key}.`)
      : String(child).trim() === ''
        ? []
        : [`${prefix}${key}`],
  );
}

test('English and Spanish have the same texts, and none is empty', () => {
  const english = textKeys(resources.en.translation).sort();

  expect(english.length).toBeGreaterThan(0);
  expect(textKeys(resources.es.translation).sort()).toEqual(english);
});
