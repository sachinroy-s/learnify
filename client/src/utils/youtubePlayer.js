export function buildYouTubeEmbedUrl(lesson) {
  if (!lesson?.youtubeVideoId) return '';
  const start = Math.max(0, Number(lesson.startSeconds || 0));
  const end = Number(lesson.endSeconds || 0);
  const params = new URLSearchParams({
    enablejsapi: '1',
    rel: '0',
    start: String(start),
  });
  if (end > start) {
    params.set('end', String(end));
  }
  return `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?${params.toString()}`;
}

export function hasReachedLessonEnd(currentTime, duration, endSeconds) {
  const current = Number(currentTime || 0);
  const endSec = Number(endSeconds || 0);
  if (endSec > 0) {
    return current >= Math.max(0, endSec - 2);
  }
  const total = Number(duration || 0);
  if (total > 2) {
    return current >= total - 2;
  }
  return false;
}
