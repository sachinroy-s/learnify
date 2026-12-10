import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, BookOpen, CheckCircle2, PlayCircle } from 'lucide-react';
import { studentService } from '@/services/student.service';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: enrollments = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['student', 'my-learning'],
    queryFn: studentService.getMyLearning,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    return <ErrorState message="Unable to load your enrolled courses." onRetry={() => refetch()} />;
  }

  const completedCount = enrollments.filter((e) => e.progress?.completionPercentage === 100).length;
  const inProgressCount = enrollments.filter(
    (e) => (e.progress?.completionPercentage || 0) > 0 && e.progress?.completionPercentage < 100
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-[#111827]">Welcome back, {user?.name}</h2>
        <p className="text-sm text-[#4B5563]">Pick up right where you left off.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Enrolled Courses</span>
            <BookOpen className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{enrollments.length}</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>In Progress</span>
            <PlayCircle className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{inProgressCount}</p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <span>Completed</span>
            <Award className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#111827]">{completedCount}</p>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-lg font-semibold text-[#111827]">My Learning</h3>
        {enrollments.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((item) => {
              const pct = item.progress?.completionPercentage || 0;
              return (
                <div
                  key={item._id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-xs"
                >
                  <div className="aspect-video bg-[#F3F4F6]">
                    {item.course.thumbnail?.url ? (
                      <img
                        src={item.course.thumbnail.url}
                        alt={item.course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#6B7280]">
                        <BookOpen className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h4 className="line-clamp-2 font-semibold text-[#111827]">{item.course.title}</h4>
                    <p className="mt-1 text-xs text-[#4B5563]">{item.course.instructor?.name}</p>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#4B5563]">Progress</span>
                        <span className="font-mono font-semibold text-[#0D9488]">{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                        <div
                          className="h-full rounded-full bg-[#0D9488] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <Link to={`/learn/${item.course._id}`} className="mt-4 block">
                      <Button className="w-full" size="sm">
                        {pct === 100 ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" /> Review Course
                          </>
                        ) : (
                          'Continue Learning'
                        )}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="You are not enrolled in any courses yet"
            description="Explore our catalog to find your next course."
            actionLabel="Explore courses"
            onAction={() => navigate('/explore')}
          />
        )}
      </div>
    </div>
  );
}
