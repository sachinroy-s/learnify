import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function AdminCoursesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'courses', statusFilter],
    queryFn: () => adminService.getCourses(statusFilter ? { status: statusFilter } : {}),
  });

  const modMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.moderateCourse(id, payload),
    onSuccess: () => {
      toast.success('Course moderation updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Moderation failed'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  const courses = data?.courses || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#111827]">Course Moderation</h2>
        <div className="flex gap-2">
          {[
            { label: 'All', value: '' },
            { label: 'Pending', value: 'pending' },
            { label: 'Published', value: 'published' },
            { label: 'Rejected', value: 'rejected' },
          ].map((tab) => (
            <Button
              key={tab.label}
              size="sm"
              variant={statusFilter === tab.value ? 'primary' : 'outline'}
              onClick={() => setStatusFilter(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Instructor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {courses.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-medium text-[#111827]">{c.title}</td>
                <td className="px-4 py-3 text-[#4B5563]">{c.instructor?.name}</td>
                <td className="px-4 py-3">
                  <Badge variant={c.status === 'published' ? 'success' : 'warning'}>
                    {c.status.replace('_', ' ')}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {c.status !== 'published' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          modMutation.mutate({ id: c._id, payload: { status: 'published' } })
                        }
                      >
                        Approve
                      </Button>
                    )}
                    {c.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          const reason = window.prompt('Rejection reason:');
                          if (reason) {
                            modMutation.mutate({
                              id: c._id,
                              payload: { status: 'rejected', rejectionReason: reason },
                            });
                          }
                        }}
                      >
                        Reject
                      </Button>
                    )}
                    {c.status === 'published' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          modMutation.mutate({ id: c._id, payload: { status: 'suspended' } })
                        }
                      >
                        Suspend
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
