import { env } from '../config/env.js';
import { AppError } from '../middleware/error.middleware.js';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

/**
 * Extract YouTube playlistId and/or videoId from a YouTube URL.
 * Returns `{ type: 'playlist' | 'video', playlistId, videoId }` or `null` if invalid.
 */
export function extractIds(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;

  const listId = parsed.searchParams.get('list')?.trim() || null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const pathId = parsed.pathname.split('/').filter(Boolean)[0] || null;
    if (listId) {
      return { type: 'playlist', playlistId: listId, videoId: pathId };
    }
    if (pathId) {
      return { type: 'video', playlistId: null, videoId: pathId };
    }
    return null;
  }

  const vParam = parsed.searchParams.get('v')?.trim() || null;
  let pathVideoId = null;
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(segments[0])) {
    pathVideoId = segments[1];
  }

  const videoId = vParam || pathVideoId;

  if (parsed.pathname === '/playlist' && listId) {
    return { type: 'playlist', playlistId: listId, videoId: null };
  }

  if (listId && (videoId || parsed.pathname === '/watch')) {
    return { type: 'playlist', playlistId: listId, videoId };
  }

  if (videoId) {
    return { type: 'video', playlistId: null, videoId };
  }

  return null;
}

/**
 * Parse ISO 8601 duration (e.g. PT1H23M45S) into total seconds.
 */
export function parseIsoDuration(iso) {
  if (!iso || typeof iso !== 'string') return 0;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

function timestampToSeconds(ts) {
  const parts = ts.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

/**
 * Parse YouTube video description chapters.
 * Requires at least 3 timestamps and the first timestamp at 0:00.
 */
export function parseChapters(description, totalDurationSeconds = 0) {
  if (!description || typeof description !== 'string') return [];

  const lineRegex = /^\s*(?:[-*•]\s*)?((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[-–|:]?\s+(.+?)\s*$/;
  const rawChapters = [];

  for (const line of description.split(/\r?\n/)) {
    const match = line.match(lineRegex);
    if (!match) continue;
    const startSeconds = timestampToSeconds(match[1]);
    const title = match[2].trim();
    if (startSeconds === null || !title) continue;
    rawChapters.push({ title, startSeconds });
  }

  if (rawChapters.length < 3 || rawChapters[0].startSeconds !== 0) {
    return [];
  }

  // Ensure strictly increasing timestamps
  for (let i = 1; i < rawChapters.length; i += 1) {
    if (rawChapters[i].startSeconds <= rawChapters[i - 1].startSeconds) {
      return [];
    }
  }

  return rawChapters.map((chap, idx) => {
    const next = rawChapters[idx + 1];
    const endSeconds = next
      ? next.startSeconds
      : totalDurationSeconds > chap.startSeconds
        ? totalDurationSeconds
        : undefined;
    const duration =
      endSeconds !== undefined ? Math.max(0, endSeconds - chap.startSeconds) : 0;

    return {
      title: chap.title,
      startSeconds: chap.startSeconds,
      endSeconds,
      duration,
    };
  });
}

async function fetchYouTubeJson(endpoint, params) {
  if (!env.YOUTUBE_API_KEY) {
    throw new AppError('YOUTUBE_API_KEY is not configured', 503, 'YOUTUBE_API_KEY_MISSING');
  }

  const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  url.searchParams.set('key', env.YOUTUBE_API_KEY);

  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) {
    throw new AppError(
      data?.error?.message || `YouTube API error (${res.status})`,
      res.status >= 400 && res.status < 500 ? 400 : 502,
      'YOUTUBE_API_ERROR'
    );
  }
  return data;
}

function pickThumbnail(thumbnails) {
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    ''
  );
}

async function fetchVideoDetails(videoIds) {
  const detailsMap = new Map();
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const data = await fetchYouTubeJson('videos', {
      part: 'contentDetails,status',
      id: chunk.join(','),
    });
    for (const item of data.items || []) {
      detailsMap.set(item.id, {
        duration: parseIsoDuration(item.contentDetails?.duration),
        embeddable: item.status?.embeddable !== false,
        privacyStatus: item.status?.privacyStatus || 'public',
      });
    }
  }
  return detailsMap;
}

/**
 * Fetch course metadata, sections, and lessons from a YouTube playlist or video URL.
 */
export async function fetchYouTubeCourseData(sourceUrl) {
  const ids = extractIds(sourceUrl);
  if (!ids) {
    throw new AppError('Invalid YouTube URL', 400, 'INVALID_YOUTUBE_URL');
  }

  if (ids.type === 'playlist') {
    const playlistRes = await fetchYouTubeJson('playlists', {
      part: 'snippet',
      id: ids.playlistId,
    });
    const playlist = playlistRes.items?.[0];
    if (!playlist) {
      throw new AppError('YouTube playlist not found', 404, 'YOUTUBE_PLAYLIST_NOT_FOUND');
    }

    const items = [];
    let pageToken;
    do {
      const page = await fetchYouTubeJson('playlistItems', {
        part: 'snippet,contentDetails',
        maxResults: 50,
        playlistId: ids.playlistId,
        pageToken,
      });
      items.push(...(page.items || []));
      pageToken = page.nextPageToken;
    } while (pageToken && items.length < 200);

    const validItems = items.filter((item) => {
      const title = item.snippet?.title;
      return item.contentDetails?.videoId && title !== 'Private video' && title !== 'Deleted video';
    });

    if (validItems.length === 0) {
      throw new AppError('YouTube playlist has no playable videos', 400, 'EMPTY_PLAYLIST');
    }

    const detailsMap = await fetchVideoDetails(
      validItems.map((item) => item.contentDetails.videoId)
    );

    const playableItems = [];
    let skippedCount = items.length - validItems.length;
    for (const item of validItems) {
      const details = detailsMap.get(item.contentDetails.videoId);
      if (!details || details.privacyStatus !== 'public' || !details.embeddable) {
        skippedCount += 1;
        continue;
      }
      playableItems.push({ item, duration: details.duration });
    }

    if (playableItems.length === 0) {
      throw new AppError(
        'No public, embeddable videos found in this YouTube playlist.',
        400,
        'NO_PLAYABLE_PLAYLIST_VIDEOS'
      );
    }

    const snippet = playlist.snippet;
    return {
      title: snippet.title,
      subtitle: `Curated YouTube playlist by ${snippet.channelTitle}`,
      description: snippet.description || snippet.title,
      thumbnail: { url: pickThumbnail(snippet.thumbnails), publicId: '' },
      sourceChannelName: snippet.channelTitle || '',
      sourceChannelUrl: snippet.channelId ? `https://www.youtube.com/channel/${snippet.channelId}` : '',
      sourceUrl,
      sourcePlaylistId: ids.playlistId,
      skippedCount,
      sections: [
        {
          title: 'Course Curriculum',
          lessons: playableItems.map(({ item, duration }, idx) => {
            const videoId = item.contentDetails.videoId;
            return {
              title: item.snippet.title,
              description: (item.snippet.description || '').slice(0, 1500),
              videoProvider: 'youtube',
              youtubeVideoId: videoId,
              duration: duration || 0,
              startSeconds: 0,
              isPreview: idx === 0,
            };
          }),
        },
      ],
    };
  }

  // Single video (optionally split into chapter lessons)
  const videoRes = await fetchYouTubeJson('videos', {
    part: 'snippet,contentDetails,status',
    id: ids.videoId,
  });
  const video = videoRes.items?.[0];
  if (!video) {
    throw new AppError('YouTube video not found', 404, 'YOUTUBE_VIDEO_NOT_FOUND');
  }
  if (video.status?.privacyStatus && video.status.privacyStatus !== 'public') {
    throw new AppError(
      'This YouTube video is private or unlisted and cannot be imported.',
      400,
      'YOUTUBE_VIDEO_NOT_PUBLIC'
    );
  }
  if (video.status?.embeddable === false) {
    throw new AppError(
      'This YouTube video does not allow embedding.',
      400,
      'YOUTUBE_VIDEO_NOT_EMBEDDABLE'
    );
  }

  const snippet = video.snippet;
  const totalDuration = parseIsoDuration(video.contentDetails?.duration);
  const chapters = parseChapters(snippet.description, totalDuration);

  const lessons =
    chapters.length >= 3
      ? chapters.map((chap, idx) => ({
          title: chap.title,
          description: '',
          videoProvider: 'youtube',
          youtubeVideoId: ids.videoId,
          duration: chap.duration,
          startSeconds: chap.startSeconds,
          endSeconds: chap.endSeconds,
          isPreview: idx === 0,
        }))
      : [
          {
            title: snippet.title,
            description: (snippet.description || '').slice(0, 1500),
            videoProvider: 'youtube',
            youtubeVideoId: ids.videoId,
            duration: totalDuration,
            startSeconds: 0,
            isPreview: true,
          },
        ];

  return {
    title: snippet.title,
    subtitle: `Curated YouTube course by ${snippet.channelTitle}`,
    description: snippet.description || snippet.title,
    thumbnail: { url: pickThumbnail(snippet.thumbnails), publicId: '' },
    sourceChannelName: snippet.channelTitle || '',
    sourceChannelUrl: snippet.channelId ? `https://www.youtube.com/channel/${snippet.channelId}` : '',
    sourceUrl,
    sourcePlaylistId: undefined,
    sections: [{ title: 'Course Lessons', lessons }],
  };
}
