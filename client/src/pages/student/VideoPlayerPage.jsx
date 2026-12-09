import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Circle, FileDown, Star } from 'lucide-react';
import { toast } from 'sonner';
import { studentService } from '@/services/student.service';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';

export function VideoPlayerPage() {
  const { courseId } = useParams();
  const queryClient = useQueryClient();
  const videoRef = useRef(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['learning', courseId],
    queryFn: () => studentService.getLearningState(courseId),
    retry: false,
  });

  const flatLessons = useMemo(() => {
    if (!data?.curriculum) return [];
    return data.curriculum.flatMap((s) => s.lessons || []);
  }, [data]);

  useEffect(() => {
    if (!activeLessonId && flatLessons.length > 0) {
      setActiveLessonId(data?.progress?.lastAccessedLesson || flatLessons[0]._id);
    }
  }, [activeLessonId, flatLessons, data]);

  const { data: playableLesson } = useQuery({
    queryKey: ['lesson-play', activeLessonId],
    queryFn: () => studentService.getPlayableLesson(activeLessonId),
    enabled: Boolean(activeLessonId),
  });

  useEffect(() => {
    if (
      videoRef.current &&
      data?.progress?.lastAccessedLesson === activeLessonId &&
      data?.progress?.lastWatchedPosition > 0
    ) {
      videoRef.current.currentTime = data.progress.lastWatchedPosition;
    }
  }, [playableLesson, activeLessonId, data]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl p-6">
        <Skeleton className="h-[480px] w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#111827]">Enrollment Required</h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          {error?.response?.data?.message || 'You must enroll in this course to open the lesson player.'}
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/explore">
            <Button>Browse Courses</Button>
          </Link>
          <Link to="/my-learning">
            <Button variant="outline">My Learning</Button>
          </Link>
        </div>
      </div>
    );
  }

  const course = data?.course;
  const curriculum = data?.curriculum || [];
  const completedIds = new Set((data?.progress?.completedLessons || []).map(String));
  const pct = data?.progress?.completionPercentage || 0;

  const currentIdx = flatLessons.findIndex((l) => l._id === activeLessonId);
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null;

  const handleToggleComplete = async () => {
    if (!activeLessonId) return;
    try {
      const res = await studentService.toggleCompleteLesson(courseId, activeLessonId);
      queryClient.invalidateQueries({ queryKey: ['learning', courseId] });
      if (res.certificate) {
        toast.success(`100% completed! Certificate issued: ${res.certificate.certificateNumber}`);
      } else {
        toast.success('Progress updated');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update progress');
    }
  };

  const handleSavePosition = () => {
    if (!videoRef.current || !activeLessonId) return;
    studentService.saveWatchPosition(courseId, activeLessonId, videoRef.current.currentTime).catch(() => {});
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      await studentService.submitReview(courseId, { rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['course'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit review');
    }
  };

  const isCompleted = completedIds.has(String(activeLessonId));

  return (
    <div className="min-h-screen bg-[#FAFAFB]">
      {/* Top Learning Bar */}
      <header className="flex h-14 items-center justify-between border-b border-gray-800 bg-[#111827] px-4 text-white">
        <div className="flex items-center gap-3">
          <Link to="/my-learning" className="inline-flex items-center gap-1.5 text-sm text-gray-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> My Learning
          </Link>
          <span className="text-gray-600">|</span>
          <h1 className="line-clamp-1 text-sm font-semibold">{course?.title}</h1>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-teal-400">{pct}% completed</span>
        </div>
      </header>

      <div className="grid lg:grid-cols-4">
        {/* Video & Details */}
        <div className="lg:col-span-3">
          <div className="aspect-video w-full bg-black">
            {playableLesson?.videoProvider === 'youtube' ? (
              playableLesson.youtubeVideoId && playableLesson.youtubeVideoId !== 'REPLACE_ME' ? (
                <iframe
                  key={playableLesson._id}
                  src={`https://www.youtube-nocookie.com/embed/${playableLesson.youtubeVideoId}?start=${playableLesson.startSeconds || 0}${playableLesson.endSeconds ? `&end=${playableLesson.endSeconds}` : ''}`}
                  title={playableLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-gray-300">
                  <p className="text-base font-semibold">Video coming soon</p>
                  <p className="text-xs text-gray-400">This demo lesson video will be available shortly.</p>
                </div>
              )
            ) : playableLesson?.playbackUrl ? (
              <video
                ref={videoRef}
                key={playableLesson.playbackUrl}
                src={playableLesson.playbackUrl}
                controls
                onPause={handleSavePosition}
                onEnded={() => {
                  if (!isCompleted) handleToggleComplete();
                }}
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                Select a lesson to begin watching.
              </div>
            )}
          </div>

          <div className="mx-auto max-w-4xl space-y-6 p-6">
            {(playableLesson?.sourceChannelName || (course?.isExternal && course?.sourceChannelName)) && (
              <p className="text-xs text-[#6B7280]">
                Video content by{' '}
                {(playableLesson?.sourceChannelUrl || course?.sourceChannelUrl) ? (
                  <a
                    href={playableLesson?.sourceChannelUrl || course?.sourceChannelUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#2563EB] hover:underline"
                  >
                    {playableLesson?.sourceChannelName || course?.sourceChannelName}
                  </a>
                ) : (
                  <span className="font-medium text-[#111827]">
                    {playableLesson?.sourceChannelName || course?.sourceChannelName}
                  </span>
                )}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#111827]">{playableLesson?.title}</h2>
                {playableLesson?.description && (
                  <p className="mt-1 text-sm text-[#4B5563]">{playableLesson.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button variant={isCompleted ? 'secondary' : 'primary'} size="sm" onClick={handleToggleComplete}>
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? 'Completed' : 'Mark as Completed'}
                </Button>
                {prevLesson && (
                  <Button variant="outline" size="sm" onClick={() => setActiveLessonId(prevLesson._id)}>
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                )}
                {nextLesson && (
                  <Button variant="outline" size="sm" onClick={() => setActiveLessonId(nextLesson._id)}>
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {playableLesson?.notes && (
              <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#111827]">Lesson Notes</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm text-[#4B5563]">{playableLesson.notes}</p>
              </div>
            )}

            {playableLesson?.resources?.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">Downloadable Resources</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {playableLesson.resources.map((res, i) => (
                    <a
                      key={i}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#F9FAFB]"
                    >
                      <FileDown className="h-3.5 w-3.5" /> {res.title}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Leave a Review */}
            <form onSubmit={handleSubmitReview} className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#111827]">Rate this course</h3>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this course..."
                className="w-full rounded-md border border-[#E5E7EB] p-2.5 text-sm"
              />
              <Button type="submit" size="sm">
                Submit Review
              </Button>
            </form>
          </div>
        </div>

        {/* Curriculum Sidebar */}
        <aside className="border-l border-[#E5E7EB] bg-white lg:min-h-[calc(100vh-3.5rem)]">
          <div className="border-b border-[#E5E7EB] px-4 py-3 font-semibold text-sm text-[#111827]">
            Course Curriculum
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {curriculum.map((sec) => (
              <div key={sec._id}>
                <div className="bg-[#FAFAFB] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[#4B5563]">
                  {sec.title}
                </div>
                <ul>
                  {sec.lessons?.map((les) => {
                    const active = les._id === activeLessonId;
                    const done = completedIds.has(String(les._id));
                    return (
                      <li key={les._id}>
                        <button
                          type="button"
                          onClick={() => setActiveLessonId(les._id)}
                          className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition ${
                            active ? 'bg-[#EFF6FF] font-medium text-[#2563EB]' : 'hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                          )}
                          <span className="line-clamp-2">{les.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
