export function formatINR(amount) {
  if (amount === 0 || amount === '0') return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${total}s`;
}

export function formatLessonCount(count = 0) {
  const n = Number(count) || 0;
  return n === 1 ? '1 lesson' : `${n} lessons`;
}

export function formatCourseCount(count = 0) {
  const n = Number(count) || 0;
  return n === 1 ? '1 course' : `${n} courses`;
}
