import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, Plus, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { instructorService } from '@/services/instructor.service';
import { formatINR } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

const STATUS_BADGE = {
  draft: 'default',
  pending: 'warning',
  pending_review: 'warning',
  published: 'success',
  rejected: 'danger',
  unpublished: 'default',
  suspended: 'danger',
};

export function InstructorCoursesPage() {
  const queryClient = useQueryClient();

  const { data: courses = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['instructor', 'courses'],
    queryFn: instructorService.getMyCourses,
  });

  const submitMutation = useMutation({
    mutationFn: instructorService.submitCourse,
    onSuccess: () => {
      toast.success('Course submitted for admin review');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Unable to submit course'),
  });

  const deleteMutation = useMutation({
    mutationFn: instructorService.deleteCourse,
    onSuccess: () => {
      toast.success('Course deleted');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'courses'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Unable to delete course'),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-[#111827]">My Courses</h2>
        <Link to="/instructor/courses/new">
          <Button>
            <Plus className="h-4 w-4" /> New Course
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message="Unable to load your courses." onRetry={() => refetch()} />
      ) : courses.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {courses.map((course) => (
                <tr key={course._id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#111827]">{course.title}</p>
                    {course.status === 'rejected' && course.rejectionReason && (
                      <p className="mt-0.5 text-xs text-[#DC2626]">
                        Reason: {course.rejectionReason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#4B5563]">{course.category?.name || '—'}</td>
                  <td className="px-4 py-3 font-mono">{formatINR(course.effectivePrice ?? course.price)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[course.status] || 'default'}>
                      {course.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/instructor/courses/${course._id}`}>
                        <Button variant="outline" size="sm">
                          <Edit className="h-3.5 w-3.5" /> Builder
                        </Button>
                      </Link>
                      {['draft', 'rejected'].includes(course.status) && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => submitMutation.mutate(course._id)}
                          isLoading={submitMutation.isPending}
                        >
                          <Send className="h-3.5 w-3.5" /> Submit
                        </Button>
                      )}
                      {['draft', 'rejected'].includes(course.status) && course.totalEnrollments === 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(course._id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No courses created yet"
          description="Create your first course draft and build out your curriculum."
        />
      )}
    </div>
  );
}
