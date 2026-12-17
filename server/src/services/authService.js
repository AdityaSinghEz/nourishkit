import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

/**
 * Password hashing and login tokens.
 *
 * Passwords are hashed with bcrypt (slow on purpose, with a random salt per
 * password). Login state is a signed JWT that holds only the user id, so the
 * server does not need to keep sessions in memory or in the database.
 */
export function createAuthService(config) {
  return {
    hashPassword: (password) => bcrypt.hash(password, config.bcryptRounds),
    verifyPassword: (password, hash) => bcrypt.compare(password, hash),

    signToken: (user) =>
      jwt.sign({ sub: String(user.id) }, config.jwtSecret, { expiresIn: config.jwtExpiresIn }),

    /** Returns the user id stored in the token, or null if it is invalid or expired. */
    verifyToken(token) {
      try {
        const payload = jwt.verify(token, config.jwtSecret);
        const id = Number(payload.sub);
        return Number.isInteger(id) ? id : null;
      } catch {
        return null;
      }
    },
  };
}
