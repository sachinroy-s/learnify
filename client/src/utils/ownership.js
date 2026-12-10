/**
 * Extract canonical string ID from a user or populated reference object.
 */
export function getEntityId(entity) {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return String(entity.id || entity._id || '');
}

/**
 * Check whether the logged-in user owns the given course.
 */
export function isCourseOwner(course, user) {
  const instructorId = getEntityId(course?.instructor);
  const userId = getEntityId(user);
  return Boolean(instructorId && userId && instructorId === userId);
}

/**
 * Check whether two user/entity references represent the same account.
 */
export function isSameUser(a, b) {
  const idA = getEntityId(a);
  const idB = getEntityId(b);
  return Boolean(idA && idB && idA === idB);
}
