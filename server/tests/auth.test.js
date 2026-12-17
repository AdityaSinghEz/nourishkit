import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { createTestContext, registerUser } from './helpers.js';

const { api, db, config } = createTestContext();

describe('POST /api/auth/register', () => {
  it('creates an account and returns a token without the password hash', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Aditya', email: 'Aditya@Example.com', password: 'longenough1' });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'aditya@example.com'); // emails are stored lowercase
    assert.ok(res.body.token);
    assert.equal(res.body.user.password_hash, undefined);
    assert.equal(res.body.user.passwordHash, undefined);
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await api
      .post('/api/auth/register')
      .send({ name: 'Hash Check', email: 'hash@example.com', password: 'plain-text-pass' });
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('hash@example.com');
    assert.notEqual(row.password_hash, 'plain-text-pass');
    assert.match(row.password_hash, /^\$2[aby]\$/);
  });

  it('rejects a duplicate email with 409', async () => {
    const body = { name: 'Dup', email: 'dup@example.com', password: 'longenough1' };
    await api.post('/api/auth/register').send(body);
    const res = await api.post('/api/auth/register').send({ ...body, email: 'DUP@example.com' });
    assert.equal(res.status, 409);
  });

  it('validates every field and reports which ones are wrong', async () => {
    const res = await api.post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['email', 'name', 'password']);
  });

  it('answers 400 for a body that is not valid JSON', async () => {
    const res = await api
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    assert.equal(res.status, 400);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password', async () => {
    const { email, password } = await registerUser(api);
    const res = await api.post('/api/auth/login').send({ email, password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const { email } = await registerUser(api);
    const wrongPassword = await api.post('/api/auth/login').send({ email, password: 'wrong-password' });
    const unknownEmail = await api
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.error.message, unknownEmail.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { auth, user } = await registerUser(api);
    const res = await api.get('/api/auth/me').set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.id, user.id);
  });

  it('rejects a missing token', async () => {
    const res = await api.get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const forged = jwt.sign({ sub: '1' }, 'not-the-real-secret');
    const res = await api.get('/api/auth/me').set('Authorization', `Bearer ${forged}`);
    assert.equal(res.status, 401);
  });

  it('rejects an expired token', async () => {
    const { user } = await registerUser(api);
    const expired = jwt.sign({ sub: String(user.id) }, config.jwtSecret, { expiresIn: -10 });
    const res = await api.get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    assert.equal(res.status, 401);
  });

  it('stops working once the account is deleted', async () => {
    const { auth, user } = await registerUser(api);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    const res = await api.get('/api/auth/me').set('Authorization', auth);
    assert.equal(res.status, 401);
  });
});

describe('rate limiting', () => {
  it('blocks repeated login attempts from one IP', async () => {
    const limited = createTestContext({ authRateLimit: { windowMs: 60_000, max: 3 } });
    const attempt = () =>
      limited.api.post('/api/auth/login').send({ email: 'a@example.com', password: 'whatever123' });

    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await attempt()).status);
    assert.deepEqual(statuses, [401, 401, 401, 429, 429]);
  });
});
