import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { useAuth } from '@/features/auth/AuthContext';
import { isSameUser } from '@/utils/ownership';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', search],
    queryFn: () => adminService.getUsers(search.trim() ? { q: search.trim() } : {}),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminService.updateUserStatus(id, status),
    onSuccess: () => {
      toast.success('User account status updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Action failed'),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => adminService.updateUserRole(id, role),
    onSuccess: () => {
      toast.success('User role updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Unable to update role'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError) return <ErrorState message="Unable to load users." onRetry={() => refetch()} />;

  const users = data?.users || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#111827]">User Management</h2>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="pl-9"
          />
        </div>
      </div>
      {users.length > 0 ? (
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
              {users.map((u) => {
                const isSelf = isSameUser(currentUser, u);
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-medium text-[#111827]">{u.name}</td>
                    <td className="px-4 py-3 text-[#4B5563]">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={isSelf || roleMutation.isPending}
                        onChange={(e) => roleMutation.mutate({ id: u._id, role: e.target.value })}
                        className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs capitalize disabled:opacity-50"
                        aria-label={`Role for ${u.name}`}
                      >
                        <option value="student">student</option>
                        <option value="teacher">teacher</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.accountStatus === 'active' ? 'success' : 'danger'}>
                        {u.accountStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!isSelf && (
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
                          {u.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No data yet" description="No users match your search criteria." />
      )}
    </div>
  );
}
