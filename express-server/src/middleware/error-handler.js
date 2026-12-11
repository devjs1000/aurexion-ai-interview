import { HttpError } from "../utils/http-error.js";

export const notFound = (req, _res, next) => {
  next(new HttpError(404, `Route ${req.method} ${req.originalUrl} not found`));
};

// Must keep 4 args so Express treats it as an error handler.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  // express.json() sets status 400 on malformed JSON bodies.
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode >= 500 ? "Internal server error" : err.message || "Bad request";

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({ error: message });
};
