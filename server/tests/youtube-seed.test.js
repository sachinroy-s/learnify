import { beforeEach, describe, expect, it, vi } from 'vitest';
import { extractIds, fetchYouTubeCourseData, parseChapters } from '../src/services/youtubeService.js';
import { env } from '../src/config/env.js';

const store = {
  categories: [],
  courses: [],
  sections: [],
  lessons: [],
  users: [],
};

let seq = 1;
const nextId = (prefix) => `${prefix}_${seq++}`;

const wrapQuery = (value) => ({
  select: () => wrapQuery(value),
  populate: () => wrapQuery(value),
  sort: () => wrapQuery(value),
  skip: () => wrapQuery(value),
  limit: () => wrapQuery(value),
  lean: async () => value,
});

vi.mock('../src/modules/categories/category.model.js', () => ({
  Category: {
    findOneAndUpdate: vi.fn((filter, update) => {
      let doc = store.categories.find((c) => c.slug === filter.slug);
      if (!doc) {
        doc = { _id: nextId('cat'), ...(update.$setOnInsert || filter) };
        store.categories.push(doc);
      }
      return wrapQuery(doc);
    }),
  },
}));

vi.mock('../src/modules/users/user.model.js', () => ({
  User: {
    findOne: vi.fn(async (filter) => store.users.find((u) => u.email === filter.email) || null),
    create: vi.fn(async (data) => {
      const doc = { _id: nextId('user'), ...data };
      store.users.push(doc);
      return doc;
    }),
  },
}));

vi.mock('../src/modules/enrollments/enrollment.model.js', () => ({
  Enrollment: {
    countDocuments: vi.fn(async () => 0),
  },
}));

vi.mock('../src/modules/payments/payment.model.js', () => ({
  Payment: {
    countDocuments: vi.fn(async () => 0),
  },
}));

vi.mock('../src/modules/courses/course.model.js', () => ({
  Course: {
    find: vi.fn((filter) => {
      const matches = store.courses.filter((c) => {
        if (filter.status && c.status !== filter.status) return false;
        if (filter.instructor && c.instructor !== filter.instructor) return false;
        if (filter.isDemo !== undefined && c.isDemo !== filter.isDemo) return false;
        if (filter.$and) {
          for (const clause of filter.$and) {
            if (clause.$or) {
              const ok = clause.$or.some((cond) => {
                if (cond.price === 0) return c.price === 0;
                if (cond.discountPrice === 0) return c.discountPrice === 0;
                if (cond.discountPrice === null) return c.discountPrice === null;
                if (cond.discountPrice?.$exists === false) return c.discountPrice === undefined;
                if (cond.discountPrice?.$gt === 0) return typeof c.discountPrice === 'number' && c.discountPrice > 0;
                return false;
              });
              if (!ok) return false;
            }
            if (clause.price?.$gt === 0 && !(c.price > 0)) return false;
          }
        }
        return true;
      });
      return wrapQuery(matches);
    }),
    findOne: vi.fn((filter) => {
      const doc =
        store.courses.find(
          (c) =>
            (filter.slug ? c.slug === filter.slug : true) &&
            (filter.status ? c.status === filter.status : true) &&
            (filter.sourcePlaylistId ? c.sourcePlaylistId === filter.sourcePlaylistId : true)
        ) || null;
      return wrapQuery(doc);
    }),
    findById: vi.fn((id) => wrapQuery(store.courses.find((c) => c._id === id) || null)),
    create: vi.fn(async (data) => {
      const doc = { _id: nextId('course'), totalLessons: 0, totalDuration: 0, ...data };
      store.courses.push(doc);
      return doc;
    }),
    findByIdAndUpdate: vi.fn(async (id, update) => {
      const doc = store.courses.find((c) => c._id === id);
      if (doc) Object.assign(doc, update);
      return doc || null;
    }),
    updateOne: vi.fn(async (filter, update) => {
      const doc = store.courses.find((c) => c._id === filter._id);
      if (doc && update.$set) Object.assign(doc, update.$set);
      return { matchedCount: doc ? 1 : 0, modifiedCount: doc ? 1 : 0 };
    }),
    countDocuments: vi.fn(async () => store.courses.length),
    deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
  },
}));

vi.mock('../src/modules/sections/section.model.js', () => ({
  Section: {
    find: vi.fn((filter) => wrapQuery(store.sections.filter((s) => s.course === filter.course))),
    findOne: vi.fn((filter) =>
      wrapQuery(
        store.sections
          .filter((s) => s.course === filter.course)
          .sort((a, b) => (a.order || 0) - (b.order || 0))[0] || null
      )
    ),
    create: vi.fn(async (data) => {
      const doc = { _id: nextId('sec'), ...data };
      store.sections.push(doc);
      return doc;
    }),
    updateOne: vi.fn(async (filter, update) => {
      const doc = store.sections.find((s) => s._id === filter._id);
      if (doc && update.$set) Object.assign(doc, update.$set);
      return { matchedCount: doc ? 1 : 0, modifiedCount: doc ? 1 : 0 };
    }),
    deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
  },
}));

vi.mock('../src/modules/lessons/lesson.model.js', () => ({
  Lesson: {
    find: vi.fn((filter) =>
      wrapQuery(
        store.lessons.filter(
          (l) =>
            l.course === filter.course &&
            (!filter.section || l.section === filter.section)
        )
      )
    ),
    findOne: vi.fn((filter) =>
      wrapQuery(
        store.lessons
          .filter((l) => l.course === filter.course && l.section === filter.section)
          .sort((a, b) => (a.order || 0) - (b.order || 0))[0] || null
      )
    ),
    create: vi.fn(async (data) => {
      const doc = { _id: nextId('les'), ...data };
      store.lessons.push(doc);
      return doc;
    }),
    updateOne: vi.fn(async (filter, update) => {
      const doc = store.lessons.find((l) => l._id === filter._id);
      if (doc && update.$set) Object.assign(doc, update.$set);
      return { matchedCount: doc ? 1 : 0, modifiedCount: doc ? 1 : 0 };
    }),
    deleteMany: vi.fn(async () => ({ deletedCount: 0 })),
  },
}));

vi.mock('../src/modules/reviews/review.model.js', () => ({
  Review: {
    find: vi.fn(() => ({
      populate: () => ({
        sort: () => ({
          limit: () => ({
            lean: async () => [],
          }),
        }),
      }),
    })),
  },
}));

const { seedBuiltInCourses } = await import('../src/scripts/seedCourses.js');
const { getPublishedCourseBySlug, listPublishedCourses } = await import(
  '../src/modules/courses/course.service.js'
);

describe('youtubeService URL & chapter parsing', () => {
  it('parses playlist URLs', () => {
    expect(extractIds('https://www.youtube.com/playlist?list=PL1234567890')).toEqual({
      type: 'playlist',
      playlistId: 'PL1234567890',
      videoId: null,
    });
  });

  it('parses watch + list URLs as playlist', () => {
    expect(extractIds('https://www.youtube.com/watch?v=abcDEF12345&list=PL999')).toEqual({
      type: 'playlist',
      playlistId: 'PL999',
      videoId: 'abcDEF12345',
    });
  });

  it('parses single video URLs', () => {
    expect(extractIds('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      type: 'video',
      playlistId: null,
      videoId: 'dQw4w9WgXcQ',
    });
  });

  it('parses youtu.be short URLs including IDs starting with a hyphen', () => {
    expect(extractIds('https://youtu.be/dQw4w9WgXcQ')).toEqual({
      type: 'video',
      playlistId: null,
      videoId: 'dQw4w9WgXcQ',
    });
    expect(extractIds('https://youtu.be/-6KHvE78Fv0')).toEqual({
      type: 'video',
      playlistId: null,
      videoId: '-6KHvE78Fv0',
    });
  });

  it('returns null for invalid or non-YouTube URLs', () => {
    expect(extractIds('not-a-url')).toBeNull();
    expect(extractIds('https://vimeo.com/123456')).toBeNull();
    expect(extractIds('https://www.youtube.com/watch')).toBeNull();
  });

  it('parses chapters when 3+ timestamps exist and the first starts at 0:00', () => {
    const description = [
      '0:00 Introduction',
      '02:30 Setup & Tools',
      '10:00 Building the API',
      '1:05:00 Deployment',
    ].join('\n');

    expect(parseChapters(description, 4200)).toEqual([
      { title: 'Introduction', startSeconds: 0, endSeconds: 150, duration: 150 },
      { title: 'Setup & Tools', startSeconds: 150, endSeconds: 600, duration: 450 },
      { title: 'Building the API', startSeconds: 600, endSeconds: 3900, duration: 3300 },
      { title: 'Deployment', startSeconds: 3900, endSeconds: 4200, duration: 300 },
    ]);
  });

  it('rejects chapters with fewer than 3 timestamps', () => {
    const description = '0:00 Intro\n05:00 Main Topic';
    expect(parseChapters(description, 600)).toEqual([]);
  });

  it('rejects chapters when the first timestamp is not 0:00', () => {
    const description = '0:15 Intro\n02:00 Setup\n05:00 Wrap Up';
    expect(parseChapters(description, 600)).toEqual([]);
  });
});

describe('seedBuiltInCourses (idempotency, placeholder skip, and missing API key)', () => {
  beforeEach(() => {
    store.categories.length = 0;
    store.courses.length = 0;
    store.sections.length = 0;
    store.lessons.length = 0;
    store.users.length = 0;
    seq = 1;
  });

  it('creates 7 paid demo courses, skips PASTE_YOUTUBE_LINK_HERE placeholders, and is idempotent', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const placeholderList = [
      {
        slug: 'yt-placeholder',
        title: 'Placeholder Course',
        categorySlug: 'web-development',
        url: 'PASTE_YOUTUBE_LINK_HERE',
      },
    ];

    const first = await seedBuiltInCourses({ apiKey: '', youtubeCourses: placeholderList });
    expect(first).toEqual({ created: 7, updated: 0, skipped: 1, failed: 0 });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('PASTE_YOUTUBE_LINK_HERE'));

    expect(store.courses).toHaveLength(7);
    expect(
      store.courses.every((c) => c.isDemo === true && c.isExternal === false && c.status === 'published')
    ).toBe(true);
    expect(store.courses.every((c) => c.totalLessons === 9 && c.totalDuration > 3000)).toBe(true);

    const teacher = store.users.find((u) => u.name === 'Learnify Library');
    expect(teacher).toBeTruthy();
    expect(teacher.role).toBe('teacher');

    // Verify course details hides youtubeVideoId/videoUrl for non-preview lessons
    const details = await getPublishedCourseBySlug(store.courses[0].slug);
    expect(details.course.effectivePrice).toBe(store.courses[0].price);
    const allLessons = details.curriculum.flatMap((s) => s.lessons);
    expect(allLessons).toHaveLength(9);
    expect(allLessons[0].isPreview).toBe(true);
    expect(allLessons[0].youtubeVideoId).toBe('98BzS5Oz5E4');
    const nonPreview = allLessons.find((l) => !l.isPreview);
    expect(nonPreview).toBeDefined();
    expect(nonPreview.youtubeVideoId).toBeUndefined();
    expect(nonPreview.previewVideoUrl).toBeUndefined();

    // Second run must be idempotent
    const second = await seedBuiltInCourses({ apiKey: '', youtubeCourses: placeholderList });
    expect(second).toEqual({ created: 0, updated: 0, skipped: 8, failed: 0 });
    expect(store.courses).toHaveLength(7);

    warnSpy.mockRestore();
  });

  it('still creates the 7 paid demo courses and skips YouTube courses when YOUTUBE_API_KEY is missing', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const summary = await seedBuiltInCourses({
      apiKey: '',
      youtubeCourses: [
        {
          slug: 'yt-test-course',
          title: 'YouTube Test Course',
          categorySlug: 'web-development',
          url: 'https://www.youtube.com/playlist?list=PL123',
        },
      ],
    });

    expect(summary).toEqual({ created: 7, updated: 0, skipped: 1, failed: 0 });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('YOUTUBE_API_KEY is missing'));
    warnSpy.mockRestore();
  });

  it('rejects non-embeddable and non-public videos and skips unavailable items in playlists', async () => {
    const origKey = env.YOUTUBE_API_KEY;
    env.YOUTUBE_API_KEY = 'test-key-for-mock-fetch';

    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    // 1. Non-embeddable single video -> 400
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 'noEmbed123',
            snippet: { title: 'Blocked', description: '', channelTitle: 'Ch', channelId: 'c1', thumbnails: {} },
            contentDetails: { duration: 'PT5M' },
            status: { embeddable: false, privacyStatus: 'public' },
          },
        ],
      }),
    });
    await expect(fetchYouTubeCourseData('https://youtu.be/noEmbed123')).rejects.toMatchObject({
      statusCode: 400,
      code: 'YOUTUBE_VIDEO_NOT_EMBEDDABLE',
    });

    // 2. Private single video -> 400
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 'priv123',
            snippet: { title: 'Private', description: '', channelTitle: 'Ch', channelId: 'c1', thumbnails: {} },
            contentDetails: { duration: 'PT5M' },
            status: { embeddable: true, privacyStatus: 'private' },
          },
        ],
      }),
    });
    await expect(fetchYouTubeCourseData('https://youtu.be/priv123')).rejects.toMatchObject({
      statusCode: 400,
      code: 'YOUTUBE_VIDEO_NOT_PUBLIC',
    });

    // 3. Playlist skips non-embeddable item and reports skippedCount
    fetchSpy
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [{ snippet: { title: 'PL', description: 'Desc', channelTitle: 'Ch', channelId: 'c1', thumbnails: {} } }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            { snippet: { title: 'Good Video', description: '' }, contentDetails: { videoId: 'v_ok' } },
            { snippet: { title: 'No Embed Video', description: '' }, contentDetails: { videoId: 'v_bad' } },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            { id: 'v_ok', contentDetails: { duration: 'PT6M' }, status: { embeddable: true, privacyStatus: 'public' } },
            { id: 'v_bad', contentDetails: { duration: 'PT4M' }, status: { embeddable: false, privacyStatus: 'public' } },
          ],
        }),
      });

    const plData = await fetchYouTubeCourseData('https://www.youtube.com/playlist?list=PL_TEST');
    expect(plData.skippedCount).toBe(1);
    expect(plData.sections[0].lessons).toHaveLength(1);
    expect(plData.sections[0].lessons[0].youtubeVideoId).toBe('v_ok');

    fetchSpy.mockRestore();
    env.YOUTUBE_API_KEY = origKey;
  });

  it('filters Explore courses by effectivePrice for free vs paid', async () => {
    store.courses.push(
      { _id: 'c_free', title: 'Free Course', status: 'published', price: 0 },
      { _id: 'c_disc_free', title: 'Discounted Free', status: 'published', price: 999, discountPrice: 0 },
      { _id: 'c_paid', title: 'Paid Course', status: 'published', price: 999, discountPrice: 499 }
    );

    const freeRes = await listPublishedCourses({ price: 'free' });
    expect(freeRes.courses.map((c) => c._id)).toEqual(['c_free', 'c_disc_free']);

    const paidRes = await listPublishedCourses({ price: 'paid' });
    expect(paidRes.courses.map((c) => c._id)).toEqual(['c_paid']);
  });
});
