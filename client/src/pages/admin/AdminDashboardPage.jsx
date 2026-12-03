import { useQuery } from '@tanstack/react-query';
import { BookOpen, Clock, IndianRupee, Users } from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { formatINR } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminService.getStats,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const s = data?.stats || {};
  const recentUsers = data?.recentUsers || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-[#111827]">Platform Overview</h2>
        <p className="text-sm text-[#4B5563]">Monitor Learnify users, courses, approvals, and revenue.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Total Users</span>
            <Users className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{s.totalUsers || 0}</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {s.totalTeachers ?? s.totalInstructors ?? 0} teachers · {s.totalStudents || 0} students
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Published Courses</span>
            <BookOpen className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{s.publishedCourses || 0}</p>
          <p className="mt-1 text-xs text-[#6B7280]">{s.totalCourses || 0} total courses</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Pending Approvals</span>
            <Clock className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
            {(s.pendingCourses || 0) + (s.pendingApplications || 0)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {s.pendingCourses || 0} courses · {s.pendingApplications || 0} instructors
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Gross Revenue</span>
            <IndianRupee className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
            {formatINR(s.totalRevenue || 0)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">{s.totalEnrollments || 0} active enrollments</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <h3 className="text-base font-semibold text-[#111827]">Recent Registrations</h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {recentUsers.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3 font-medium text-[#111827]">{u.name}</td>
                <td className="px-4 py-3 text-[#4B5563]">{u.email}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.accountStatus === 'active' ? 'success' : 'danger'}>
                    {u.accountStatus}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
