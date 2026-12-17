import { unauthorized } from '../utils/http.js';
import { toPublicUser } from '../repositories/userRepository.js';

/**
 * Builds the middleware that protects routes.
 * The client sends `Authorization: Bearer <token>`; on success the user is
 * available to the route as `req.user`.
 */
export function createAuthMiddleware({ authService, users }) {
  function requireAuth(req, res, next) {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(unauthorized());

    const userId = authService.verifyToken(token);
    if (!userId) return next(unauthorized('Your session has expired. Please log in again.'));

    // Look the user up so a deleted account stops working immediately.
    const user = toPublicUser(users.findById(userId));
    if (!user) return next(unauthorized());

    req.user = user;
    return next();
  }

  return { requireAuth };
}
