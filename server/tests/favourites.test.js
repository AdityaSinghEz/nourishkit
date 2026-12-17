import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTestContext, registerUser } from './helpers.js';

const { api, db } = createTestContext();

describe('favourites', () => {
  it('require a logged-in user', async () => {
    assert.equal((await api.get('/api/favourites')).status, 401);
    assert.equal((await api.put('/api/favourites/1')).status, 401);
    assert.equal((await api.delete('/api/favourites/1')).status, 401);
  });

  it('start empty', async () => {
    const { auth } = await registerUser(api);
    const res = await api.get('/api/favourites').set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ids: [], items: [] });
  });

  it('can be added, listed newest first, and removed', async () => {
    const { auth } = await registerUser(api);

    assert.equal((await api.put('/api/favourites/3').set('Authorization', auth)).status, 200);
    assert.equal((await api.put('/api/favourites/7').set('Authorization', auth)).status, 200);

    let list = await api.get('/api/favourites').set('Authorization', auth);
    assert.deepEqual(list.body.ids, [7, 3]);
    assert.deepEqual(
      list.body.items.map((item) => item.id),
      [7, 3],
    );

    const removed = await api.delete('/api/favourites/7').set('Authorization', auth);
    assert.equal(removed.body.favourited, false);

    list = await api.get('/api/favourites').set('Authorization', auth);
    assert.deepEqual(list.body.ids, [3]);
  });

  it('can be added twice without creating duplicates', async () => {
    const { auth, user } = await registerUser(api);
    await api.put('/api/favourites/5').set('Authorization', auth);
    await api.put('/api/favourites/5').set('Authorization', auth);
    const { count } = db
      .prepare('SELECT COUNT(*) AS count FROM favourites WHERE user_id = ?')
      .get(user.id);
    assert.equal(count, 1);
  });

  it('are private to each user', async () => {
    const alice = await registerUser(api);
    const bob = await registerUser(api);
    await api.put('/api/favourites/2').set('Authorization', alice.auth);

    const res = await api.get('/api/favourites').set('Authorization', bob.auth);
    assert.deepEqual(res.body.ids, []);
  });

  it('reject recipes that do not exist and bad ids', async () => {
    const { auth } = await registerUser(api);
    assert.equal((await api.put('/api/favourites/9999').set('Authorization', auth)).status, 404);
    assert.equal((await api.put('/api/favourites/abc').set('Authorization', auth)).status, 400);
  });

  it('show up in the recipe favourite count', async () => {
    const alice = await registerUser(api);
    const bob = await registerUser(api);
    await api.put('/api/favourites/1').set('Authorization', alice.auth);
    await api.put('/api/favourites/1').set('Authorization', bob.auth);

    const res = await api.get('/api/recipes/protein-oats-bowl');
    assert.equal(res.body.recipe.favouriteCount, 2);
  });

  it('are deleted together with the user (foreign key cascade)', async () => {
    const { auth, user } = await registerUser(api);
    await api.put('/api/favourites/4').set('Authorization', auth);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    const { count } = db
      .prepare('SELECT COUNT(*) AS count FROM favourites WHERE user_id = ?')
      .get(user.id);
    assert.equal(count, 0);
  });
});

describe('POST /api/favourites/sync', () => {
  it('merges guest favourites into the account and skips unknown ids', async () => {
    const { auth } = await registerUser(api);
    await api.put('/api/favourites/1').set('Authorization', auth);

    const res = await api
      .post('/api/favourites/sync')
      .set('Authorization', auth)
      .send({ recipeIds: [1, 2, 3, 9999] });

    assert.equal(res.status, 200);
    assert.deepEqual([...res.body.ids].sort((a, b) => a - b), [1, 2, 3]);
  });

  it('can be repeated safely', async () => {
    const { auth } = await registerUser(api);
    const body = { recipeIds: [4, 5] };
    await api.post('/api/favourites/sync').set('Authorization', auth).send(body);
    const res = await api.post('/api/favourites/sync').set('Authorization', auth).send(body);
    assert.equal(res.body.ids.length, 2);
  });

  it('validates the body', async () => {
    const { auth } = await registerUser(api);
    const res = await api
      .post('/api/favourites/sync')
      .set('Authorization', auth)
      .send({ recipeIds: 'nope' });
    assert.equal(res.status, 400);
  });
});
