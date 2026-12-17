import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';
import { seedDatabase } from '../src/db/seed.js';

/** A fresh app on a seeded in-memory database. Every test file gets its own. */
export function createTestContext(configOverrides = {}) {
  const config = loadConfig({
    env: 'test',
    dbPath: ':memory:',
    staticDir: null,
    bcryptRounds: 4, // fast hashing: security does not matter for throwaway test users
    authRateLimit: { windowMs: 60_000, max: 1000 },
    ...configOverrides,
  });
  const db = openDatabase(':memory:');
  seedDatabase(db);
  const app = createApp({ db, config });
  return { app, db, config, api: request(app) };
}

let counter = 0;

/** Registers a new user and returns { user, token, auth } where auth is the header value. */
export async function registerUser(api, overrides = {}) {
  counter += 1;
  const body = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'correct-horse-battery',
    ...overrides,
  };
  const res = await api.post('/api/auth/register').send(body);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { ...res.body, email: body.email, password: body.password, auth: `Bearer ${res.body.token}` };
}
