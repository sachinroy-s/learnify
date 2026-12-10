import { describe, expect, it } from 'vitest';
import { buildYouTubeEmbedUrl, hasReachedLessonEnd } from './youtubePlayer.js';

describe('youtubePlayer chapter helpers', () => {
  it('builds a youtube-nocookie embed URL with start and end parameters for chapter lessons', () => {
    const url = buildYouTubeEmbedUrl({
      youtubeVideoId: 'YSD7Lcjed4Y',
      startSeconds: 633,
      endSeconds: 854,
    });
    expect(url).toContain('https://www.youtube-nocookie.com/embed/YSD7Lcjed4Y?');
    expect(url).toContain('start=633');
    expect(url).toContain('end=854');
    expect(url).toContain('enablejsapi=1');
  });

  it('triggers reached-end at endSeconds - 2 for chapter lessons instead of waiting for full video end', () => {
    const fullVideoDuration = 8162;
    const chapterEnd = 854;

    expect(hasReachedLessonEnd(850, fullVideoDuration, chapterEnd)).toBe(false);
    expect(hasReachedLessonEnd(852, fullVideoDuration, chapterEnd)).toBe(true);
    expect(hasReachedLessonEnd(854, fullVideoDuration, chapterEnd)).toBe(true);
  });

  it('triggers reached-end at duration - 2 for full-video lessons without endSeconds', () => {
    expect(hasReachedLessonEnd(420, 425, 0)).toBe(false);
    expect(hasReachedLessonEnd(423, 425, 0)).toBe(true);
  });
});
