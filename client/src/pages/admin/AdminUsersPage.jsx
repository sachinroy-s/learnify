import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function AdminUsersPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => adminService.getUsers(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateUserStatus(id, status),
    onSuccess: () => {
      toast.success('User account status updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Action failed'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;

  const users = data?.users || [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">User Management</h2>
      <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3 font-medium text-[#111827]">{u.name}</td>
                <td className="px-4 py-3 text-[#4B5563]">{u.email}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.accountStatus === 'active' ? 'success' : 'danger'}>
                    {u.accountStatus}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  {u.role !== 'admin' && (
                    <Button
                      size="sm"
                      variant={u.accountStatus === 'active' ? 'destructive' : 'outline'}
                      onClick={() =>
                        statusMutation.mutate({
                          id: u._id,
                          status: u.accountStatus === 'active' ? 'suspended' : 'active',
                        })
                      }
                    >
                      {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
