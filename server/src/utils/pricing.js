/**
 * Compute the canonical effective price for a course.
 * Returns discountPrice if set and strictly lower than regular price, otherwise price.
 */
export function getEffectivePrice(course) {
  const price = Number(course?.price) || 0;
  const discount = course?.discountPrice;
  if (discount !== null && discount !== undefined && Number(discount) < price) {
    return Math.max(0, Number(discount));
  }
  return Math.max(0, price);
}

/**
 * Attach `effectivePrice` to a plain course object without mutating the input.
 */
export function withEffectivePrice(course) {
  if (!course) return course;
  return {
    ...course,
    effectivePrice: getEffectivePrice(course),
  };
}
