import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDuration, formatINR, formatLessonCount } from '@/utils/formatters';

export function CourseCard({ course }) {
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [course.thumbnail?.url]);

  const effectivePrice = course.effectivePrice ?? course.price;
  const hasDiscount = effectivePrice < course.price;

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#EFF6FF]">
        {course.thumbnail?.url && !imgError ? (
          <img
            src={course.thumbnail.url}
            alt={course.thumbnailAlt || course.title}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#EFF6FF] text-[#2563EB]">
            <BookOpen className="h-8 w-8" />
          </div>
        )}
        {course.category?.name && (
          <Badge variant="default" className="absolute left-3 top-3 bg-white/90 backdrop-blur">
            {course.category.name}
          </Badge>
        )}
        {course.isDemo && (
          <Badge variant="warning" className="absolute right-3 top-3">
            Demo
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-base font-semibold text-[#111827] group-hover:text-[#2563EB]">
          {course.title}
        </h3>
        <p className="mt-1 text-xs text-[#4B5563]">
          {course.instructor?.name || 'Learnify Instructor'}
        </p>

        <div className="mt-3 flex items-center gap-3 text-xs text-[#4B5563]">
          <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {(course.averageRating || 0).toFixed(1)}
            <span className="font-normal text-[#6B7280]">({course.totalReviews || 0})</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(course.totalDuration)}
          </span>
          <span>{formatLessonCount(course.totalLessons)}</span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#F3F4F6] pt-3">
          <div className="flex items-baseline gap-2">
            {effectivePrice === 0 ? (
              <Badge variant="success">Free</Badge>
            ) : (
              <>
                <span className="font-mono text-base font-bold text-[#111827]">
                  {formatINR(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="font-mono text-xs text-[#6B7280] line-through">
                    {formatINR(course.price)}
                  </span>
                )}
              </>
            )}
          </div>
          <span className="text-xs capitalize text-[#6B7280]">{course.difficulty}</span>
        </div>
      </div>
    </Link>
  );
}
