import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { studentService } from '@/services/student.service';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: studentService.getNotifications,
  });

  const markAllMutation = useMutation({
    mutationFn: studentService.markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (isError) return <ErrorState message="Unable to load notifications." onRetry={() => refetch()} />;

  const notifications = data?.notifications || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-[#111827]">Notifications</h2>
        {notifications.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {notifications.length > 0 ? (
        <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-start gap-3 p-4 ${n.isRead ? 'bg-white' : 'bg-[#EFF6FF]/40'}`}
            >
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">{n.title}</h3>
                <p className="text-sm text-[#4B5563]">{n.message}</p>
                <span className="mt-1 block text-xs text-[#6B7280]">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No notifications" description="You are all caught up." />
      )}
    </div>
  );
}
