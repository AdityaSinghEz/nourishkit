import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTestContext } from './helpers.js';

const reply = (status, body) => async () => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => body,
});

const sample = {
  results: [
    {
      id: 1,
      title: 'Paneer Wrap',
      readyInMinutes: 20,
      spoonacularSourceUrl: 'https://spoonacular.com/paneer-wrap-1',
      nutrition: { nutrients: [{ name: 'Calories', amount: 410.4 }, { name: 'Protein', amount: 22.6 }] },
    },
  ],
};

test('online search returns trimmed recipes and reuses cached results', async () => {
  let calls = 0;
  const { api } = createTestContext({
    spoonacularKey: 'test-key',
    fetchImpl: async (...args) => {
      calls += 1;
      return reply(200, sample)(...args);
    },
  });

  const first = await api.get('/api/discover?q=paneer').expect(200);
  await api.get('/api/discover?q=Paneer').expect(200);

  assert.equal(calls, 1);
  assert.equal(first.body.items[0].calories, 410);
  assert.equal(first.body.items[0].protein, 23);
});

test('online search explains when there is no key or no quota left', async () => {
  const noKey = createTestContext({ spoonacularKey: '' });
  await noKey.api.get('/api/discover?q=paneer').expect(503);

  const used = createTestContext({ spoonacularKey: 'test-key', fetchImpl: reply(402, {}) });
  const res = await used.api.get('/api/discover?q=paneer').expect(503);
  assert.match(res.body.error.message, /daily limit/);
});

test('online search rejects very short queries', async () => {
  const { api } = createTestContext({ spoonacularKey: 'test-key' });
  await api.get('/api/discover?q=a').expect(400);
});
