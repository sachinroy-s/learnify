import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { studentService } from '@/services/student.service';
import { CourseCard } from '@/components/courses/CourseCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';

export function WishlistPage() {
  const queryClient = useQueryClient();
  const { data: wishlist = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'wishlist'],
    queryFn: studentService.getWishlist,
  });

  const removeMutation = useMutation({
    mutationFn: studentService.removeFromWishlist,
    onSuccess: () => {
      toast.success('Removed from wishlist');
      queryClient.invalidateQueries({ queryKey: ['student', 'wishlist'] });
    },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError) return <ErrorState message="Unable to load your wishlist." onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Saved Wishlist</h2>
      {wishlist.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((item) => (
            <div key={item._id} className="space-y-2">
              <CourseCard course={item.course} />
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => removeMutation.mutate(item.course._id)}
              >
                <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" /> Remove
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="Your wishlist is empty" description="Save courses to revisit them later." />
      )}
    </div>
  );
}
