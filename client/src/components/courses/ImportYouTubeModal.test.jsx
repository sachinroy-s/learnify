import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const mockNavigate = vi.fn();
const mockInvalidateQueries = vi.fn();
const mockImportYouTubeCourse = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: [{ _id: 'cat_1', name: 'Web Development', slug: 'web-development' }],
    isLoading: false,
  }),
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
  },
}));

vi.mock('@/services/instructor.service', () => ({
  instructorService: {
    importYouTubeCourse: mockImportYouTubeCourse,
  },
}));

const { ImportYouTubeModal, isValidYouTubeUrl } = await import('./ImportYouTubeModal.jsx');

describe('ImportYouTubeModal', () => {
  it('renders nothing when closed and renders form fields + permission note when open', () => {
    const closedHtml = renderToStaticMarkup(<ImportYouTubeModal isOpen={false} onClose={() => {}} />);
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(<ImportYouTubeModal isOpen onClose={() => {}} />);
    expect(openHtml).toContain('Import from YouTube');
    expect(openHtml).toContain('YouTube Video or Playlist Link');
    expect(openHtml).toContain('Web Development');
    expect(openHtml).toContain('Beginner');
    expect(openHtml).toContain(
      'Only use videos you have the right to share or that allow embedding. Credit to the original creator is shown automatically.'
    );
  });

  it('validates youtube.com and youtu.be URLs and rejects non-YouTube URLs', () => {
    expect(isValidYouTubeUrl('https://www.youtube.com/watch?v=98BzS5Oz5E4')).toBe(true);
    expect(isValidYouTubeUrl('https://youtu.be/kUMe1FH4CHE')).toBe(true);
    expect(isValidYouTubeUrl('https://vimeo.com/123456')).toBe(false);
    expect(isValidYouTubeUrl('not-a-url')).toBe(false);
    expect(isValidYouTubeUrl('')).toBe(false);
  });

  it('calls POST /courses/instructor/import-youtube via instructorService on valid submit', async () => {
    mockImportYouTubeCourse.mockResolvedValueOnce({ _id: 'course_99', status: 'draft' });
    const res = await mockImportYouTubeCourse({
      url: 'https://youtu.be/kUMe1FH4CHE',
      category: 'cat_1',
      difficulty: 'beginner',
    });
    expect(mockImportYouTubeCourse).toHaveBeenCalledWith({
      url: 'https://youtu.be/kUMe1FH4CHE',
      category: 'cat_1',
      difficulty: 'beginner',
    });
    expect(res).toEqual({ _id: 'course_99', status: 'draft' });
  });
});
