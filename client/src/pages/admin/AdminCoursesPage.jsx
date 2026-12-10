import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { formatINR } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { Pagination } from '@/components/common/Pagination';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function AdminCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || '');
  const [page, setPage] = useState(1);
  const [previewCourseId, setPreviewCourseId] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setStatusFilter(searchParams.get('status') || '');
    setPage(1);
  }, [searchParams]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'courses', statusFilter, page],
    queryFn: () =>
      adminService.getCourses({
        page,
        limit: 50,
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
  });

  const { data: previewData, isLoading: previewLoading } = useQuery({
    queryKey: ['admin', 'course-preview', previewCourseId],
    queryFn: () => adminService.getCoursePreview(previewCourseId),
    enabled: Boolean(previewCourseId),
  });

  const modMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.moderateCourse(id, payload),
    onSuccess: () => {
      toast.success('Course moderation updated');
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setPreviewCourseId(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Moderation failed'),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError) {
    return (
      <ErrorState
        message="Unable to load courses for moderation."
        onRetry={() => refetch()}
      />
    );
  }
  const courses = data?.courses || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: courses.length };

  const handleTabChange = (val) => {
    setStatusFilter(val);
    setPage(1);
    if (val) setSearchParams({ status: val });
    else setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#111827]">Course Moderation</h2>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All', value: '' },
            { label: 'Pending', value: 'pending' },
            { label: 'Published', value: 'published' },
            { label: 'Rejected', value: 'rejected' },
            { label: 'Unpublished', value: 'unpublished' },
          ].map((tab) => (
            <Button
              key={tab.label}
              size="sm"
              variant={statusFilter === tab.value ? 'primary' : 'outline'}
              onClick={() => handleTabChange(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {courses.length > 0 ? (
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
                    <Badge
                      variant={
                        c.status === 'published'
                          ? 'success'
                          : c.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {(c.status || 'no status').replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setPreviewCourseId(c._id)}>
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Button>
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
                      {['pending', 'pending_review'].includes(c.status) && (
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
                            modMutation.mutate({ id: c._id, payload: { status: 'unpublished' } })
                          }
                        >
                          Unpublish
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
        <EmptyState title="No data yet" description="No courses match the selected filter." />
      )}

      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />

      {/* Course Preview Modal */}
      {previewCourseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#111827]">
                  {previewData?.course?.title || 'Loading preview...'}
                </h3>
                {previewData?.course && (
                  <p className="text-xs text-[#4B5563]">
                    {previewData.course.category?.name} · {formatINR(previewData.course.effectivePrice ?? previewData.course.price)} ·{' '}
                    {previewData.course.difficulty}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewCourseId(null)}
                className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {previewLoading ? (
              <Skeleton className="mt-4 h-40 w-full" />
            ) : previewData?.course ? (
              <div className="mt-4 space-y-4 text-sm">
                <p className="text-[#4B5563]">{previewData.course.description}</p>
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#111827]">
                    Curriculum ({previewData.curriculum?.length || 0} sections)
                  </h4>
                  {previewData.curriculum?.map((sec) => (
                    <div key={sec._id} className="rounded-md border border-[#E5E7EB] p-3">
                      <p className="font-medium text-[#111827]">{sec.title}</p>
                      <ul className="mt-2 space-y-1 text-xs text-[#4B5563]">
                        {sec.lessons?.map((l) => (
                          <li key={l._id} className="flex items-center justify-between">
                            <span>{l.title}</span>
                            {l.videoUrl && (
                              <a
                                href={l.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#2563EB] hover:underline"
                              >
                                Video link
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
