import { AppError } from './error.middleware.js';

/**
 * Validate req.body, req.query, and/or req.params against Zod schemas.
 */
export function validate(schemas) {
  return (req, res, next) => {
    const errors = [];

    for (const key of ['body', 'query', 'params']) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(req[key]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: key,
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req[key] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
    }
    return next();
  };
}
