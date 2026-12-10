import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Circle, FileDown, Lock, Star } from 'lucide-react';
import { toast } from 'sonner';
import { studentService } from '@/services/student.service';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (window.__learnifyYtPromise) return window.__learnifyYtPromise;

  window.__learnifyYtPromise = new Promise((resolve) => {
    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve(window.YT);
    };
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return window.__learnifyYtPromise;
}

export function VideoPlayerPage() {
  const { courseId } = useParams();
  const queryClient = useQueryClient();
  const videoRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const reachedEndTriggeredRef = useRef(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [localReachedIds, setLocalReachedIds] = useState(() => new Set());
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

  const completedIds = useMemo(
    () => new Set((data?.progress?.completedLessons || []).map(String)),
    [data]
  );

  const serverReachedIds = useMemo(
    () => new Set((data?.progress?.reachedEndLessons || []).map(String)),
    [data]
  );

  const isCompleted = completedIds.has(String(activeLessonId));

  const isPlaceholder = useMemo(() => {
    if (!playableLesson) return false;
    if (playableLesson.videoProvider === 'youtube') {
      return !playableLesson.youtubeVideoId || playableLesson.youtubeVideoId === 'REPLACE_ME';
    }
    return !playableLesson.playbackUrl;
  }, [playableLesson]);

  const hasReachedEnd =
    isCompleted ||
    serverReachedIds.has(String(activeLessonId)) ||
    localReachedIds.has(String(activeLessonId));

  const handleVideoReachedEnd = useCallback(async () => {
    if (!activeLessonId || isPlaceholder) return;
    const lessonKey = String(activeLessonId);
    if (reachedEndTriggeredRef.current === lessonKey) return;
    reachedEndTriggeredRef.current = lessonKey;

    setLocalReachedIds((prev) => {
      const next = new Set(prev);
      next.add(lessonKey);
      return next;
    });

    try {
      await studentService.markLessonReachedEnd(courseId, activeLessonId);
      if (!completedIds.has(lessonKey)) {
        const res = await studentService.toggleCompleteLesson(courseId, activeLessonId);
        if (res.certificate) {
          toast.success(`100% completed! Certificate issued: ${res.certificate.certificateNumber}`);
        } else {
          toast.success('Lesson completed!');
        }
      }
      queryClient.invalidateQueries({ queryKey: ['learning', courseId] });
    } catch (err) {
      reachedEndTriggeredRef.current = null;
      toast.error(err.response?.data?.message || 'Unable to update progress');
    }
  }, [activeLessonId, isPlaceholder, courseId, completedIds, queryClient]);

  // Reset per-lesson trigger when switching lessons
  useEffect(() => {
    reachedEndTriggeredRef.current = null;
  }, [activeLessonId]);

  // YouTube IFrame Player API integration for end detection
  useEffect(() => {
    if (
      !playableLesson ||
      playableLesson.videoProvider !== 'youtube' ||
      !playableLesson.youtubeVideoId ||
      playableLesson.youtubeVideoId === 'REPLACE_ME'
    ) {
      return undefined;
    }

    let cancelled = false;
    let pollInterval = null;
    const iframeId = `yt-player-${playableLesson._id}`;

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT?.Player) return;
      const el = document.getElementById(iframeId);
      if (!el) return;

      const checkNearEnd = (player) => {
        try {
          const current = typeof player.getCurrentTime === 'function' ? player.getCurrentTime() : 0;
          const endSec = Number(playableLesson.endSeconds || 0);
          if (endSec > 0) {
            if (current >= Math.max(0, endSec - 2)) {
              handleVideoReachedEnd();
            }
            return;
          }
          const duration = typeof player.getDuration === 'function' ? player.getDuration() : 0;
          if (duration > 2 && current >= duration - 2) {
            handleVideoReachedEnd();
          }
        } catch {
          // Ignore transient player state reads
        }
      };

      const player = new YT.Player(iframeId, {
        events: {
          onStateChange: (event) => {
            if (event.data === 0) {
              handleVideoReachedEnd();
            } else if (event.data === 1) {
              if (!pollInterval) {
                pollInterval = window.setInterval(() => checkNearEnd(player), 1000);
              }
            } else if (pollInterval) {
              window.clearInterval(pollInterval);
              pollInterval = null;
            }
          },
        },
      });
      ytPlayerRef.current = player;
    });

    return () => {
      cancelled = true;
      if (pollInterval) window.clearInterval(pollInterval);
      if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === 'function') {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore destroy errors on unmount
        }
      }
      ytPlayerRef.current = null;
    };
  }, [playableLesson, handleVideoReachedEnd]);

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
  const pct = data?.progress?.completionPercentage || 0;
  const canRateCourse = pct >= 25;

  const currentIdx = flatLessons.findIndex((l) => l._id === activeLessonId);
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null;

  const handleMarkCompletedClick = async () => {
    if (!activeLessonId || isPlaceholder || !hasReachedEnd || isCompleted) return;
    try {
      const res = await studentService.toggleCompleteLesson(courseId, activeLessonId);
      queryClient.invalidateQueries({ queryKey: ['learning', courseId] });
      if (res.certificate) {
        toast.success(`100% completed! Certificate issued: ${res.certificate.certificateNumber}`);
      } else {
        toast.success('Lesson completed!');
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
    if (!canRateCourse) return;
    try {
      await studentService.submitReview(courseId, { rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['course'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit review');
    }
  };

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
                  id={`yt-player-${playableLesson._id}`}
                  key={playableLesson._id}
                  src={`https://www.youtube-nocookie.com/embed/${playableLesson.youtubeVideoId}?enablejsapi=1&rel=0&start=${playableLesson.startSeconds || 0}${playableLesson.endSeconds ? `&end=${playableLesson.endSeconds}` : ''}`}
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
                onEnded={handleVideoReachedEnd}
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
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#111827]">{playableLesson?.title}</h2>
                {playableLesson?.description && (
                  <p className="mt-1 text-sm text-[#4B5563]">{playableLesson.description}</p>
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {isCompleted ? (
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0D9488] px-3 text-xs font-semibold text-white">
                      <CheckCircle2 className="h-4 w-4" />
                      Completed
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isPlaceholder || !hasReachedEnd}
                      onClick={handleMarkCompletedClick}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark as Completed
                    </Button>
                  )}
                  {isCompleted && nextLesson && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveLessonId(nextLesson._id)}
                    >
                      Next lesson <ChevronRight className="h-4 w-4" />
                    </Button>
                  )}
                  {prevLesson && (
                    <Button variant="outline" size="sm" onClick={() => setActiveLessonId(prevLesson._id)}>
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </Button>
                  )}
                  {!isCompleted && nextLesson && (
                    <Button variant="outline" size="sm" onClick={() => setActiveLessonId(nextLesson._id)}>
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {!isCompleted && isPlaceholder && (
                  <p className="text-xs text-[#6B7280]">
                    Video coming soon, this lesson cannot be completed yet
                  </p>
                )}
                {!isCompleted && !isPlaceholder && !hasReachedEnd && (
                  <p className="text-xs text-[#6B7280]">
                    Finish the video to complete this lesson
                  </p>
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
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#111827]">Rate this course</h3>
                {!canRateCourse && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]">
                    <Lock className="h-3.5 w-3.5" /> Complete at least 25% of the course to leave a review ({pct}% done)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    disabled={!canRateCourse}
                    onClick={() => setRating(star)}
                    className="p-0.5 disabled:cursor-not-allowed disabled:opacity-50"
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
                disabled={!canRateCourse}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  canRateCourse
                    ? 'Share your experience with this course...'
                    : 'Complete at least 25% of the course to unlock reviews.'
                }
                className="w-full rounded-md border border-[#E5E7EB] p-2.5 text-sm disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]"
              />
              <Button type="submit" size="sm" disabled={!canRateCourse}>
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
