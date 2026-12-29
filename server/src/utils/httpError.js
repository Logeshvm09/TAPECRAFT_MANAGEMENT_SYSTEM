/**
 * Create a structured HTTP error for centralized error handling.
 * @param {number} statusCode
 * @param {string} message
 * @param {Array|Object|null} [details]
 */
export function createHttpError(statusCode, message, details = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (details) {
    err.details = details;
  }
  return err;
}
