import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createAuthMiddleware } from './middleware/auth.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { createFavouriteRepository } from './repositories/favouriteRepository.js';
import { createRecipeRepository } from './repositories/recipeRepository.js';
import { createUserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/auth.js';
import { createDiscoverRouter } from './routes/discover.js';
import { createFavouritesRouter } from './routes/favourites.js';
import { createHealthRouter } from './routes/health.js';
import { createRecipesRouter } from './routes/recipes.js';
import { createTagsRouter } from './routes/tags.js';
import { createAuthService } from './services/authService.js';
import { createDiscoverService } from './services/discoverService.js';

/**
 * Builds the Express app. The database and config are passed in (instead of
 * imported) so tests can run the whole API against an in-memory database.
 */
export function createApp({ db, config }) {
  const app = express();
  app.disable('x-powered-by');
  // Hosting platforms put a proxy in front of the app; trust it so req.ip is the real client.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Online search results show images hosted by Spoonacular.
      contentSecurityPolicy: {
        directives: { 'img-src': ["'self'", 'data:', 'https://img.spoonacular.com'] },
      },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without an Origin header (curl, same-origin) are always fine.
        callback(null, !origin || config.clientOrigins.includes(origin));
      },
    }),
  );
  app.use(express.json({ limit: '10kb' }));

  const recipes = createRecipeRepository(db);
  const users = createUserRepository(db);
  const favourites = createFavouriteRepository(db);
  const authService = createAuthService(config);
  const { requireAuth } = createAuthMiddleware({ authService, users });
  const authLimiter = createRateLimiter(config.authRateLimit);

  const discoverService = createDiscoverService({
    apiKey: config.spoonacularKey,
    fetchImpl: config.fetchImpl,
  });

  app.use('/api/health', createHealthRouter({ db }));
  app.use('/api/recipes', createRecipesRouter({ recipes }));
  app.use(
    '/api/discover',
    createDiscoverRouter({ discoverService, limiter: createRateLimiter(config.discoverRateLimit) }),
  );
  app.use('/api/tags', createTagsRouter({ recipes }));
  app.use('/api/auth', createAuthRouter({ users, authService, requireAuth, authLimiter }));
  app.use('/api/favourites', createFavouritesRouter({ favourites, recipes, requireAuth }));
  app.use('/api', notFoundHandler);

  // In production one server hosts both the API and the built React app.
  if (config.staticDir && fs.existsSync(path.join(config.staticDir, 'index.html'))) {
    app.use(express.static(config.staticDir));
    // Any other GET is a client-side route such as /recipes/protein-oats-bowl.
    app.get('*', (req, res) => res.sendFile(path.join(config.staticDir, 'index.html')));
  }

  app.use(createErrorHandler(config));
  return app;
}
