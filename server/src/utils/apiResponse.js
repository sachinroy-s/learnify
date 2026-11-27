/**
 * Standardized API response helper.
 */
export function sendResponse(res, { statusCode = 200, message = 'Success', data = null, meta = undefined }) {
  const payload = {
    success: statusCode < 400,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}
