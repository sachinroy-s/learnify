import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, Globe, PlayCircle, Star, Users, X } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace.service';
import { formatDuration, formatINR } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { CurriculumAccordion } from '@/components/courses/CurriculumAccordion';

export function CourseDetailsPage() {
  const { slug } = useParams();
  const [previewLesson, setPreviewLesson] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => marketplaceService.getCourseBySlug(slug),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data?.course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#111827]">Course not found</h1>
        <p className="mt-2 text-sm text-[#4B5563]">This course may have been unpublished or removed.</p>
        <Link to="/explore" className="mt-4 inline-block">
          <Button>Browse Courses</Button>
        </Link>
      </div>
    );
  }

  const { course, curriculum, reviews } = data;
  const hasDiscount =
    course.discountPrice !== null &&
    course.discountPrice !== undefined &&
    course.discountPrice < course.price;
  const effectivePrice = hasDiscount ? course.discountPrice : course.price;

  return (
    <div>
      {/* Dark Header Banner */}
      <section className="bg-[#111827] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="space-y-4 lg:col-span-2">
            {course.category?.name && <Badge variant="primary">{course.category.name}</Badge>}
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{course.title}</h1>
            {course.subtitle && <p className="text-base text-gray-300">{course.subtitle}</p>}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
              <span className="inline-flex items-center gap-1 font-medium text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" />
                {(course.averageRating || 0).toFixed(1)} ({course.totalReviews || 0} reviews)
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4" /> {course.totalEnrollments || 0} students
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" /> {formatDuration(course.totalDuration)}
              </span>
              <span className="inline-flex items-center gap-1 capitalize">
                <Globe className="h-4 w-4" /> {course.language} · {course.difficulty}
              </span>
            </div>

            {course.instructor && (
              <p className="text-sm text-gray-300">
                Created by{' '}
                <Link
                  to={`/instructors/${course.instructor._id}`}
                  className="font-medium text-blue-400 hover:underline"
                >
                  {course.instructor.name}
                </Link>
              </p>
            )}
          </div>

          {/* Purchase / Enrollment Card */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 text-[#111827] shadow-lg">
            {course.thumbnail?.url && (
              <img
                src={course.thumbnail.url}
                alt={course.title}
                className="aspect-video w-full rounded-md object-cover"
              />
            )}
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-mono text-3xl font-bold">{formatINR(effectivePrice)}</span>
              {hasDiscount && (
                <span className="font-mono text-base text-[#6B7280] line-through">
                  {formatINR(course.price)}
                </span>
              )}
            </div>
            <Link to="/login" className="mt-4 block">
              <Button className="w-full" size="lg">
                {effectivePrice === 0 ? 'Enroll for Free' : 'Buy Course'}
              </Button>
            </Link>
            <p className="mt-3 text-center text-xs text-[#6B7280]">
              Full lifetime access · Certificate of completion
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        {course.learningObjectives?.length > 0 && (
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-6">
            <h2 className="text-xl font-bold text-[#111827]">What you&apos;ll learn</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.learningObjectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#4B5563]">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h2 className="text-xl font-bold text-[#111827]">Course Curriculum</h2>
          <p className="mt-1 mb-4 text-sm text-[#4B5563]">
            {course.totalLessons || 0} lessons · {formatDuration(course.totalDuration)} total length
          </p>
          <CurriculumAccordion curriculum={curriculum} onPreview={(l) => setPreviewLesson(l)} />
        </div>

        {course.requirements?.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-[#111827]">Requirements</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#4B5563]">
              {course.requirements.map((req, i) => (
                <li key={i}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h2 className="text-xl font-bold text-[#111827]">Description</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
            {course.description}
          </p>
        </div>

        {/* Reviews */}
        <div>
          <h2 className="text-xl font-bold text-[#111827]">Student Reviews</h2>
          {reviews?.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {reviews.map((rev) => (
                <div key={rev._id} className="rounded-lg border border-[#E5E7EB] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111827]">{rev.student?.name}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {rev.rating}
                    </span>
                  </div>
                  {rev.comment && <p className="mt-2 text-sm text-[#4B5563]">{rev.comment}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#6B7280]">No reviews yet.</p>
          )}
        </div>
      </section>

      {/* Preview Video Modal */}
      {previewLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-[#111827] text-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-blue-400" />
                <span className="text-sm font-semibold">Free Preview: {previewLesson.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLesson(null)}
                className="rounded p-1 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {previewLesson.previewVideoUrl ? (
                <video src={previewLesson.previewVideoUrl} controls autoPlay className="h-full w-full" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  Preview video URL not configured for this lesson.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
