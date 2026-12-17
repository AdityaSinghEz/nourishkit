import { Router } from 'express';
import { toPublicUser } from '../repositories/userRepository.js';
import { parseLogin, parseRegistration } from '../middleware/validate.js';
import { asyncHandler, conflict, unauthorized } from '../utils/http.js';

export function createAuthRouter({ users, authService, requireAuth, authLimiter }) {
  const router = Router();

  // POST /api/auth/register { name, email, password } -> 201 { user, token }
  router.post(
    '/register',
    authLimiter,
    asyncHandler(async (req, res) => {
      const { name, email, password } = parseRegistration(req.body);

      if (users.findByEmail(email)) throw conflict('An account with this email already exists');

      const passwordHash = await authService.hashPassword(password);
      let row;
      try {
        row = users.create({ name, email, passwordHash });
      } catch (error) {
        // Two sign-ups with the same email at the same moment: the UNIQUE constraint wins.
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          throw conflict('An account with this email already exists');
        }
        throw error;
      }

      const user = toPublicUser(row);
      res.status(201).json({ user, token: authService.signToken(user) });
    }),
  );

  // POST /api/auth/login { email, password } -> { user, token }
  router.post(
    '/login',
    authLimiter,
    asyncHandler(async (req, res) => {
      const { email, password } = parseLogin(req.body);

      const row = users.findByEmail(email);
      const valid = row ? await authService.verifyPassword(password, row.password_hash) : false;
      // Same message for "no such email" and "wrong password" so emails cannot be probed.
      if (!valid) throw unauthorized('Invalid email or password');

      const user = toPublicUser(row);
      res.json({ user, token: authService.signToken(user) });
    }),
  );

  // GET /api/auth/me -> { user }
  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
