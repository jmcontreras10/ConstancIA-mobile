import bundled from '@/shared/exercises/catalog.json';
import { catalogSchema } from '@/shared/types/exercise';

import { checkDraft, toDraft } from './exerciseForm';

const catalog = catalogSchema.parse(bundled);

const draft = (changes: Partial<ReturnType<typeof toDraft>>) => ({
  ...toDraft(undefined, {}),
  name: 'Zottman curl',
  ...changes,
});

test('only the name is required, and empty values are left out', () => {
  const { valid, values } = checkDraft(draft({ name: '  Zottman   curl ' }), catalog, []);
  expect(valid).toBe(true);
  expect(JSON.parse(JSON.stringify(values))).toEqual({ name: 'Zottman curl' });
  expect(checkDraft(draft({ name: '  ' }), catalog, []).errors).toEqual({ name: 'empty' });
});

test('a name in use is rejected, except by the exercise that has it', () => {
  const own = [{ _id: 'mine', name: 'Zottman curl' }];
  expect(checkDraft(draft({}), catalog, own).errors).toEqual({ name: { takenBy: 'mine' } });
  expect(checkDraft(draft({ name: 'zottman CURL' }), catalog, own, 'mine').valid).toBe(true);
  expect(checkDraft(draft({ name: 'Squat' }), catalog, own, 'mine').valid).toBe(false);
});

test.each([
  ['example.com/video', 'https://example.com/video'],
  [' http://example.com ', 'http://example.com'],
  ['https://www.example.com/watch?v=1', 'https://www.example.com/watch?v=1'],
])('the link %s is saved as %s', (link, saved) => {
  const { valid, values } = checkDraft(draft({ link }), catalog, []);
  expect(valid).toBe(true);
  expect(values.link).toBe(saved);
});

test.each(['video', 'my video.com', 'javascript:alert(1)', 'tel:123', 'https://'])(
  'the link %s is rejected',
  (link) => expect(checkDraft(draft({ link }), catalog, []).errors).toEqual({ link: true }),
);

test('a new exercise starts with what was searched, and ignores an unknown group', () => {
  expect(toDraft(undefined, { name: 'Row', group: 'back' })).toMatchObject({
    name: 'Row',
    muscleGroup: 'back',
  });
  expect(toDraft(undefined, { group: 'other' }).muscleGroup).toBeNull();
});
