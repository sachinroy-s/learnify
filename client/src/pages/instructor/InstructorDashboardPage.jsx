import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, IndianRupee, Plus, Users, Youtube } from 'lucide-react';
import { instructorService } from '@/services/instructor.service';
import { formatINR } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ImportYouTubeModal } from '@/components/courses/ImportYouTubeModal';

const STATUS_BADGE = {
  draft: 'default',
  pending: 'warning',
  pending_review: 'warning',
  published: 'success',
  rejected: 'danger',
  unpublished: 'default',
  suspended: 'danger',
};

export function InstructorDashboardPage() {
  const [importModalOpen, setImportModalOpen] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['instructor', 'dashboard'],
    queryFn: instructorService.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Unable to load Teacher Dashboard"
        description="Please refresh the page or check your connection."
      />
    );
  }

  const stats = data?.stats || { totalCourses: 0, publishedCourses: 0, totalStudents: 0, totalEarnings: 0 };
  const recentCourses = data?.recentCourses || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#111827]">Instructor Overview</h2>
          <p className="text-sm text-[#4B5563]">Manage your courses, curriculum, and student reach.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => setImportModalOpen(true)}>
            <Youtube className="h-4 w-4" /> Import from YouTube
          </Button>
          <Link to="/instructor/courses/new">
            <Button>
              <Plus className="h-4 w-4" /> Create New Course
            </Button>
          </Link>
        </div>
      </div>

      <ImportYouTubeModal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Total Courses</span>
            <BookOpen className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{stats.totalCourses}</p>
          <p className="mt-1 text-xs text-[#6B7280]">{stats.publishedCourses} published</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Enrolled Students</span>
            <Users className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{stats.totalStudents}</p>
          <p className="mt-1 text-xs text-[#6B7280]">Across all courses</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>
              Total Earnings <span className="text-xs text-[#6B7280]">(Test data)</span>
            </span>
            <IndianRupee className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">
            {formatINR(stats.totalEarnings)}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">70% instructor revenue share</p>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#111827]">My Courses ({recentCourses.length})</h3>
          <Link to="/instructor/courses" className="text-sm font-medium text-[#2563EB] hover:underline">
            Manage all
          </Link>
        </div>

        {recentCourses.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Students Enrolled</th>
                  <th className="px-4 py-3">Earnings (Test)</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {recentCourses.map((c) => (
                  <tr key={c._id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#111827]">{c.title}</p>
                      {c.status === 'rejected' && c.rejectionReason && (
                        <p className="mt-0.5 text-xs text-[#DC2626]">Reason: {c.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_BADGE[c.status] || 'default'}>
                        {c.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono">{c.totalEnrollments || 0}</td>
                    <td className="px-4 py-3 font-mono">{formatINR(c.earnings || 0)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/instructor/courses/${c._id}`}
                        className="text-sm font-medium text-[#2563EB] hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No data yet"
            description="You haven't created any courses yet. Start building your first course with sections, video lessons, and resources."
          />
        )}
      </div>
    </div>
  );
}
