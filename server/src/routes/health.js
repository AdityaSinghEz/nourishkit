import { Router } from 'express';

export function createHealthRouter({ db }) {
  const router = Router();

  // Used by hosting platforms to check that the app and its database are alive.
  router.get('/', (req, res) => {
    const { recipes } = db.prepare('SELECT COUNT(*) AS recipes FROM recipes').get();
    res.json({ status: 'ok', recipes, uptimeSeconds: Math.round(process.uptime()) });
  });

  return router;
}
