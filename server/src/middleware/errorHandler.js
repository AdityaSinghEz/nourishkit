import { HttpError } from '../utils/http.js';

/** Answers unknown /api routes with JSON instead of Express's default HTML page. */
export function notFoundHandler(req, res) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.originalUrl}` } });
}

/**
 * Turns every error into a JSON response with a consistent shape:
 *   { error: { message, details? } }
 * Unexpected errors are logged but never leak internals to the client.
 */
export function createErrorHandler(config) {
  // Express recognises error handlers by their four arguments.
  // eslint-disable-next-line no-unused-vars
  return function errorHandler(err, req, res, next) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: { message: err.message, details: err.details } });
    }

    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: { message: 'Request body is too large' } });
    }

    if (config.env !== 'test') {
      console.error(err);
    }
    return res.status(500).json({ error: { message: 'Something went wrong on our side' } });
  };
}
