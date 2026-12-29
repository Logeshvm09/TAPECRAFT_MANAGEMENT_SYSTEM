/**
 * Wrap async route handlers so rejected promises reach Express error middleware.
 * @param {Function} fn
 */
export default function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
