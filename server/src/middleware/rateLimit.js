/**
 * A small in-memory rate limiter: each IP may make `max` requests per `windowMs`.
 * It is enough for a single server. With several servers you would keep the
 * counters in a shared store such as Redis instead.
 */
export function createRateLimiter({ windowMs, max }) {
  const hits = new Map(); // ip -> { count, resetAt }

  // Forget expired entries now and then so the map cannot grow forever.
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(ip);
    }
  }, windowMs);
  cleanup.unref();

  return function rateLimit(req, res, next) {
    const now = Date.now();
    const entry = hits.get(req.ip);

    if (!entry || entry.resetAt <= now) {
      hits.set(req.ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res
        .status(429)
        .json({ error: { message: 'Too many attempts. Please try again later.' } });
    }
    return next();
  };
}
