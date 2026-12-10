import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function CategoriesPage() {
  const { data: categories = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['categories'],
    queryFn: marketplaceService.getCategories,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-[#111827]">Course Categories</h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          Explore structured courses organized by discipline and career path.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
        ) : isError ? (
          <div className="col-span-full">
            <ErrorState message="Unable to load categories." onRetry={() => refetch()} />
          </div>
        ) : categories.length > 0 ? (
          categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="rounded-lg border border-[#E5E7EB] bg-white p-6 shadow-xs transition hover:border-[#2563EB]"
            >
              <BookOpen className="h-6 w-6 text-[#2563EB]" />
              <h2 className="mt-3 text-lg font-semibold text-[#111827]">{cat.name}</h2>
              <p className="mt-1 text-sm text-[#4B5563]">
                {cat.description || `Browse all ${cat.name} courses`}
              </p>
            </Link>
          ))
        ) : (
          <div className="col-span-full">
            <EmptyState
              title="No categories available"
              description="Categories created by administrators will appear here."
            />
          </div>
        )}
      </div>
    </div>
  );
}
