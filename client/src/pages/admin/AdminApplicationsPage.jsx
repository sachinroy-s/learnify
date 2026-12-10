import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function AdminApplicationsPage() {
  const queryClient = useQueryClient();

  const { data: applications = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'applications'],
    queryFn: () => adminService.getApplications(),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.reviewApplication(id, payload),
    onSuccess: () => {
      toast.success('Application reviewed');
      queryClient.invalidateQueries({ queryKey: ['admin', 'applications'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Review failed'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError) {
    return (
      <ErrorState
        message="Unable to load instructor applications."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Instructor Applications</h2>
      {applications.length > 0 ? (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-semibold text-[#111827]">{app.user?.name}</h3>
                  <Badge
                    variant={
                      app.status === 'approved'
                        ? 'success'
                        : app.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {app.status}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-[#2563EB]">{app.headline}</p>
                <p className="text-sm text-[#4B5563]">{app.bio}</p>
                <p className="text-xs text-[#6B7280]">
                  Expertise: {app.expertise?.join(', ')} · {app.experienceYears} yrs exp
                </p>
              </div>

              {app.status === 'pending' && (
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      reviewMutation.mutate({ id: app._id, payload: { status: 'approved' } })
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      const reason = window.prompt('Rejection reason:');
                      if (reason) {
                        reviewMutation.mutate({
                          id: app._id,
                          payload: { status: 'rejected', rejectionReason: reason },
                        });
                      }
                    }}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No instructor applications" description="New applications will appear here." />
      )}
    </div>
  );
}
