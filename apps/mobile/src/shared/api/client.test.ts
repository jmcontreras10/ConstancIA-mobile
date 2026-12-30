import { z } from 'zod';

import { hasServer, request } from './client';

const schema = z.object({ version: z.number() });
const fetchMock = jest.fn();
const realFetch = globalThis.fetch;

const answer = (status: number, content: string) =>
  fetchMock.mockResolvedValue({
    ok: status < 300,
    status,
    text: () => Promise.resolve(content),
  });

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'http://server.test/';
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

afterAll(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  globalThis.fetch = realFetch;
});

test('sends the body and the token, and returns the checked answer', async () => {
  answer(200, '{"version":2}');

  expect(await request('/catalog', { method: 'POST', body: { a: 1 }, token: 't', schema })).toEqual(
    { version: 2 },
  );
  expect(fetchMock).toHaveBeenCalledWith(
    'http://server.test/v1/catalog',
    expect.objectContaining({
      method: 'POST',
      body: '{"a":1}',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer t' },
    }),
  );
});

test.each([204, 304])('a %s has nothing to read', async (status) => {
  answer(status, '');
  expect(await request('/catalog', { schema })).toBeNull();
});

test('an error keeps the code of the contract', async () => {
  answer(409, '{"error":{"code":"email_taken","message":"Taken"}}');
  await expect(request('/accounts')).rejects.toMatchObject({ code: 'email_taken', status: 409 });
});

test.each([
  ['a page instead of JSON', 502, '<html>'],
  ['an answer with another shape', 200, '{"version":"2"}'],
])('%s is an error of the server', async (_, status, content) => {
  answer(status, content);
  await expect(request('/catalog', { schema })).rejects.toMatchObject({ code: 'server_error' });
});

test('no connection, or no server at all, is offline', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network request failed'));
  await expect(request('/catalog')).rejects.toMatchObject({ code: 'offline' });

  delete process.env.EXPO_PUBLIC_API_URL;
  expect(hasServer()).toBe(false);
  await expect(request('/catalog')).rejects.toMatchObject({ code: 'offline' });
});
