import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check, Clock, ExternalLink, Globe, Heart, PlayCircle, Star, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { marketplaceService } from '@/services/marketplace.service';
import { studentService } from '@/services/student.service';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDuration, formatINR, formatLessonCount } from '@/utils/formatters';
import { isCourseOwner } from '@/utils/ownership';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { CurriculumAccordion } from '@/components/courses/CurriculumAccordion';

export function CourseDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();
  const [previewLesson, setPreviewLesson] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [imgError, setImgError] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => marketplaceService.getCourseBySlug(slug),
  });

  useEffect(() => {
    setImgError(false);
  }, [data?.course?.thumbnail?.url]);

  const courseId = data?.course?._id;
  const { data: enrollmentData } = useQuery({
    queryKey: ['enrollment', courseId],
    queryFn: () => studentService.checkEnrollment(courseId),
    enabled: Boolean(isAuthenticated && courseId),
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

  const { course, curriculum, reviews, videoCredits = [] } = data;
  const effectivePrice = course.effectivePrice ?? course.price;
  const hasDiscount = effectivePrice < course.price;
  const isEnrolled = enrollmentData?.isEnrolled;
  const isTeacherRole = user?.role === 'teacher' || user?.role === 'instructor';
  const isOwnerTeacher = isTeacherRole && isCourseOwner(course, user);
  const isOtherTeacher = isTeacherRole && !isOwnerTeacher;
  const firstPreviewLesson = curriculum
    ?.flatMap((sec) => sec.lessons || [])
    .find((lesson) => lesson.isPreview);

  const handleEnrollFree = async () => {
    setEnrolling(true);
    try {
      await studentService.enrollFree(course._id);
      toast.success('Enrolled! Starting course...');
      queryClient.invalidateQueries({ queryKey: ['enrollment', course._id] });
      queryClient.invalidateQueries({ queryKey: ['student', 'my-learning'] });
      navigate(`/learn/${course._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Unable to process enrollment');
    } finally {
      setEnrolling(false);
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      await studentService.addToWishlist(course._id);
      toast.success('Added to your wishlist');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update wishlist');
    }
  };

  return (
    <div>
      {/* Dark Header Banner */}
      <section className="bg-[#111827] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              {course.category?.name && <Badge variant="primary">{course.category.name}</Badge>}
              {course.isDemo && <Badge variant="warning">Demo course</Badge>}
            </div>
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
            {course.isExternal && (course.sourceChannelName || course.sourceUrl) && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300">
                {course.sourceChannelName && (
                  <span>
                    Video content by{' '}
                    {course.sourceChannelUrl ? (
                      <a
                        href={course.sourceChannelUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-blue-400 hover:underline"
                      >
                        {course.sourceChannelName}
                      </a>
                    ) : (
                      <span className="font-medium text-white">{course.sourceChannelName}</span>
                    )}
                  </span>
                )}
                {course.sourceUrl && (
                  <a
                    href={course.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-400 hover:underline"
                  >
                    Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Purchase / Enrollment Card */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 text-[#111827] shadow-lg">
            {course.thumbnail?.url && !imgError ? (
              <img
                src={course.thumbnail.url}
                alt={course.thumbnailAlt || course.title}
                onError={() => setImgError(true)}
                loading="lazy"
                className="aspect-video w-full rounded-md object-cover"
              />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB]">
                <BookOpen className="h-10 w-10" />
              </div>
            )}
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-mono text-3xl font-bold">{formatINR(effectivePrice)}</span>
              {hasDiscount && (
                <span className="font-mono text-base text-[#6B7280] line-through">
                  {formatINR(course.price)}
                </span>
              )}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-2">
                {!isAuthenticated && (
                  <Button className="flex-1" size="lg" onClick={() => navigate('/login')}>
                    Log in to enroll
                  </Button>
                )}

                {isAuthenticated && user?.role === 'student' && isEnrolled && (
                  <Button
                    className="flex-1"
                    size="lg"
                    onClick={() => navigate(`/learn/${course._id}`)}
                  >
                    Go to course
                  </Button>
                )}

                {isAuthenticated && user?.role === 'student' && !isEnrolled && effectivePrice === 0 && (
                  <Button className="flex-1" size="lg" isLoading={enrolling} onClick={handleEnrollFree}>
                    Enroll for free
                  </Button>
                )}

                {isAuthenticated && user?.role === 'student' && !isEnrolled && effectivePrice > 0 && (
                  <Button
                    className="flex-1"
                    size="lg"
                    onClick={() => navigate(`/checkout/${course._id}`)}
                  >
                    Buy now (test mode)
                  </Button>
                )}

                {isAuthenticated && isOwnerTeacher && (
                  <Button
                    className="flex-1"
                    size="lg"
                    onClick={() => navigate(`/instructor/courses/${course._id}`)}
                  >
                    Manage course
                  </Button>
                )}

                {isAuthenticated && isOtherTeacher && (
                  <div className="flex-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-center text-sm text-[#4B5563]">
                    Sign in as a student to enroll
                  </div>
                )}

                {isAuthenticated && !isEnrolled && user?.role === 'student' && (
                  <Button variant="outline" size="lg" onClick={handleWishlist} aria-label="Add to wishlist">
                    <Heart className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {firstPreviewLesson && (
                <button
                  type="button"
                  onClick={() => setPreviewLesson(firstPreviewLesson)}
                  className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#2563EB] hover:underline"
                >
                  <PlayCircle className="h-4 w-4" />
                  Watch free preview
                </button>
              )}
            </div>
            <p className="mt-3 text-center text-xs text-[#6B7280]">
              {effectivePrice > 0
                ? 'Demo payments only. No real money is charged.'
                : 'Full lifetime access · Certificate of completion'}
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
            {formatLessonCount(course.totalLessons)} · {formatDuration(course.totalDuration)} total length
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

        {videoCredits.length > 0 && (
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
            <h2 className="text-lg font-bold text-[#111827]">Video credits</h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Embedded YouTube lessons in this course are credited to their original creators:
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {videoCredits.map((credit) => (
                <li key={credit.name}>
                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#DBEAFE]"
                    >
                      {credit.name} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1 text-xs font-medium text-[#374151]">
                      {credit.name}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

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
              {previewLesson.videoProvider === 'youtube' ? (
                previewLesson.youtubeVideoId && previewLesson.youtubeVideoId !== 'REPLACE_ME' ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${previewLesson.youtubeVideoId}?start=${previewLesson.startSeconds || 0}${previewLesson.endSeconds ? `&end=${previewLesson.endSeconds}` : ''}`}
                    title={previewLesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    className="h-full w-full border-0"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center text-gray-300">
                    <p className="text-base font-semibold">Video coming soon</p>
                    <p className="text-xs text-gray-400">This demo preview video will be available shortly.</p>
                  </div>
                )
              ) : previewLesson.previewVideoUrl ? (
                <video src={previewLesson.previewVideoUrl} controls autoPlay className="h-full w-full" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  Preview video URL not configured for this lesson.
                </div>
              )}
            </div>
            {(previewLesson.sourceChannelName || (course?.isExternal && course?.sourceChannelName)) && (
              <div className="border-t border-gray-800 px-5 py-2.5 text-xs text-gray-300">
                Video content by{' '}
                {(previewLesson.sourceChannelUrl || course?.sourceChannelUrl) ? (
                  <a
                    href={previewLesson.sourceChannelUrl || course?.sourceChannelUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-400 hover:underline"
                  >
                    {previewLesson.sourceChannelName || course?.sourceChannelName}
                  </a>
                ) : (
                  <span className="font-medium text-white">
                    {previewLesson.sourceChannelName || course?.sourceChannelName}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
