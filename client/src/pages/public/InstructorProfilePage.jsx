import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Star, Users } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { CourseCard } from '@/components/courses/CourseCard';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';

export function InstructorProfilePage() {
  const { id } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['instructor', id],
    queryFn: () => marketplaceService.getInstructorProfile(id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data?.instructor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState title="Instructor not found" description="This instructor profile is unavailable." />
      </div>
    );
  }

  const { instructor, courses, stats } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-xs">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EFF6FF] text-2xl font-bold text-[#2563EB]">
            {instructor.name?.charAt(0).toUpperCase()}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[#111827]">{instructor.name}</h1>
            <p className="text-sm font-medium text-[#2563EB]">{instructor.headline || 'Learnify Instructor'}</p>
            <div className="flex flex-wrap gap-5 pt-2 text-sm text-[#4B5563]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" /> {stats.totalCourses} courses
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {stats.totalStudents} students
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {stats.averageRating} avg rating
              </span>
            </div>
          </div>
        </div>
        {instructor.bio && <p className="mt-6 text-sm leading-relaxed text-[#4B5563]">{instructor.bio}</p>}
      </div>

      <div>
        <h2 className="text-xl font-bold text-[#111827]">Published Courses ({courses.length})</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((c) => (
            <CourseCard key={c._id} course={c} />
          ))}
        </div>
      </div>
    </div>
  );
}
