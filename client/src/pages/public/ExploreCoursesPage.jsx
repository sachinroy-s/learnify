import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { CourseCard } from '@/components/courses/CourseCard';
import { formatCourseCount } from '@/utils/formatters';
import { CourseCardSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { Button } from '@/components/ui/Button';

export function ExploreCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const price = searchParams.get('price') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const minRating = searchParams.get('minRating') || '';
  const sort = searchParams.get('sort') || 'popular';
  const page = Number(searchParams.get('page') || 1);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams({});

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: marketplaceService.getCategories,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['courses', { q, category, price, difficulty, minRating, sort, page }],
    queryFn: () =>
      marketplaceService.getCourses({ q, category, price, difficulty, minRating, sort, page }),
  });

  const courses = data?.courses || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };
  const hasActiveFilters = Boolean(q || category || price || difficulty || minRating);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E7EB] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-[#111827]">
            {q ? `Search results for "${q}"` : 'Explore Courses'}
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            {isLoading
              ? 'Loading courses...'
              : hasActiveFilters
              ? `${formatCourseCount(meta.total)} found`
              : `${formatCourseCount(meta.total)} available`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Filter by keyword..."
              className="h-9 rounded-md border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="h-9 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
            aria-label="Sort courses"
          >
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-4">
        {/* Filters Sidebar */}
        <aside className="space-y-6 rounded-lg border border-[#E5E7EB] bg-white p-5 self-start">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827]">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </span>
            <button type="button" onClick={clearFilters} className="text-xs text-[#2563EB] hover:underline">
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => updateParam('category', e.target.value)}
              className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Price
            </label>
            <select
              value={price}
              onChange={(e) => updateParam('price', e.target.value)}
              className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm"
            >
              <option value="">All Prices</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => updateParam('difficulty', e.target.value)}
              className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm"
            >
              <option value="">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
              Minimum Rating
            </label>
            <select
              value={minRating}
              onChange={(e) => updateParam('minRating', e.target.value)}
              className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-sm"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5 &amp; up</option>
              <option value="4">4.0 &amp; up</option>
              <option value="3">3.0 &amp; up</option>
            </select>
          </div>
        </aside>

        {/* Course Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <CourseCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <EmptyState
              title="Unable to load courses"
              description="Something went wrong while fetching courses. Please try again."
              actionLabel="Retry"
              onAction={() => refetch()}
            />
          ) : courses.length > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => (
                  <CourseCard key={course._id} course={course} />
                ))}
              </div>
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={(nextPage) => updateParam('page', String(nextPage))}
              />
            </>
          ) : (
            <EmptyState
              title="No matching courses found"
              description="Try adjusting your search keywords or clearing your active filters."
              actionLabel="Clear Filters"
              onAction={clearFilters}
            />
          )}
        </div>
      </div>
    </div>
  );
}
