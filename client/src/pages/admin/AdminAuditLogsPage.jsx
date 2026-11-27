import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function AdminAuditLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => adminService.getAuditLogs(),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  const logs = data?.logs || [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Administrative Audit Logs</h2>
      <div className="overflow-x-auto rounded-lg border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {logs.map((log) => (
              <tr key={log._id}>
                <td className="px-4 py-3">
                  <Badge variant="primary">{log.action}</Badge>
                </td>
                <td className="px-4 py-3 text-[#4B5563]">{log.actor?.email || 'System'}</td>
                <td className="px-4 py-3 text-[#4B5563]">{log.targetType}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
