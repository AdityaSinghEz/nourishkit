import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { seedDatabase } from './db/seed.js';

const config = loadConfig();
const db = openDatabase(config.dbPath);

// Safe to run on every start: recipes are matched by slug and updated in place,
// so favourites are kept. This also fills a fresh database on a new server.
const { recipes } = seedDatabase(db);

const app = createApp({ db, config });
const server = app.listen(config.port, () => {
  console.log(`NourishKit API listening on http://localhost:${config.port} (${recipes} recipes)`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
