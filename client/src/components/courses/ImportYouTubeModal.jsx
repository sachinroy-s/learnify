import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Youtube } from 'lucide-react';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace.service';
import { instructorService } from '@/services/instructor.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

export function isValidYouTubeUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    return ALLOWED_YT_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function ImportYouTubeModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: marketplaceService.getCategories,
    enabled: isOpen,
  });

  useEffect(() => {
    if (!category && categories.length > 0) {
      setCategory(categories[0]._id);
    }
  }, [categories, category]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isValidYouTubeUrl(url)) {
      setErrorMsg('Please enter a valid youtube.com or youtu.be link.');
      return;
    }

    if (!category) {
      setErrorMsg('Please select a category.');
      return;
    }

    setSubmitting(true);
    try {
      const course = await instructorService.importYouTubeCourse({
        url: url.trim(),
        category,
        difficulty,
      });
      toast.success('Course imported as draft! Review lessons and submit when ready.');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
      setUrl('');
      onClose?.();
      navigate(course?._id ? `/instructor/courses/${course._id}` : '/instructor/courses');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to import from YouTube. Please check the link and try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-youtube-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-[#2563EB]" />
            <h3 id="import-youtube-title" className="text-lg font-semibold text-[#111827]">
              Import from YouTube
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="yt-url-input" className="mb-1.5 block text-sm font-medium text-[#111827]">
              YouTube Video or Playlist Link
            </label>
            <Input
              id="yt-url-input"
              name="url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or playlist link"
              disabled={submitting}
              required
            />
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Only use videos you have the right to share or that allow embedding. Credit to the
              original creator is shown automatically.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="yt-category-select" className="mb-1.5 block text-sm font-medium text-[#111827]">
                Category
              </label>
              <select
                id="yt-category-select"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={submitting || categoriesLoading}
                className="flex h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                {categories.length === 0 ? (
                  <option value="">{categoriesLoading ? 'Loading...' : 'No categories available'}</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="yt-difficulty-select" className="mb-1.5 block text-sm font-medium text-[#111827]">
                Difficulty
              </label>
              <select
                id="yt-difficulty-select"
                name="difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                disabled={submitting}
                className="flex h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
              {errorMsg}
            </div>
          )}

          {submitting && (
            <p className="text-sm font-medium text-[#2563EB]">
              Importing, this can take a few seconds
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting} disabled={submitting}>
              {submitting ? 'Importing, this can take a few seconds' : 'Import'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
