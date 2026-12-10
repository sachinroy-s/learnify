import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function AdminReviewsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: () => adminService.getReviews(),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteReview,
    onSuccess: () => {
      toast.success('Review deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Unable to delete review'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError) return <ErrorState message="Unable to load reviews." onRetry={() => refetch()} />;
  const reviews = data?.reviews || [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Review Moderation</h2>
      {reviews.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {reviews.map((rev) => (
                <tr key={rev._id}>
                  <td className="px-4 py-3 font-medium text-[#111827]">{rev.course?.title || '—'}</td>
                  <td className="px-4 py-3 text-[#4B5563]">{rev.student?.name || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {rev.rating}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-3 text-[#4B5563]">{rev.comment || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(rev._id)}
                      isLoading={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-[#DC2626]" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No reviews to moderate" description="Student course reviews will appear here." />
      )}
    </div>
  );
}
