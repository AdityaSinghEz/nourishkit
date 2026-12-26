import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Reads settings from environment variables and applies safe defaults.
 * Tests pass `overrides` to get an in-memory database and fast password hashing.
 */
export function loadConfig(overrides = {}) {
  const env = process.env.NODE_ENV ?? 'development';
  const isProduction = env === 'production';

  const jwtSecret =
    overrides.jwtSecret ?? process.env.JWT_SECRET ?? (isProduction ? null : 'dev-only-secret-change-me');
  if (!jwtSecret) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  }

  return {
    env,
    isProduction,
    port: Number(process.env.PORT ?? 4000),
    dbPath: process.env.DB_PATH ?? path.join(serverRoot, 'data', 'nourishkit.db'),
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
    bcryptRounds: 10,
    clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    // If this folder exists the API also serves the built React app from it.
    staticDir: process.env.STATIC_DIR ?? path.resolve(serverRoot, '..', 'client', 'dist'),
    // Login and register are limited per IP to slow down password guessing.
    authRateLimit: { windowMs: 15 * 60 * 1000, max: 20 },
    // Optional: enables the "search online" feature.
    spoonacularKey: process.env.SPOONACULAR_API_KEY ?? '',
    discoverRateLimit: { windowMs: 15 * 60 * 1000, max: 10 },
    ...overrides,
  };
}
