import { useState } from 'react';
import { ChevronDown, Lock, PlayCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDuration, formatLessonCount } from '@/utils/formatters';

export function CurriculumAccordion({ curriculum = [], onPreview }) {
  const [openIds, setOpenIds] = useState(() => (curriculum[0] ? [curriculum[0]._id] : []));

  const toggle = (id) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (curriculum.length === 0) {
    return <p className="text-sm text-[#4B5563]">Curriculum details are being updated.</p>;
  }

  return (
    <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      {curriculum.map((section) => {
        const isOpen = openIds.includes(section._id);
        return (
          <div key={section._id}>
            <button
              type="button"
              onClick={() => toggle(section._id)}
              className="flex w-full items-center justify-between bg-[#FAFAFB] px-4 py-3.5 text-left hover:bg-[#F3F4F6]"
            >
              <div>
                <h4 className="text-sm font-semibold text-[#111827]">{section.title}</h4>
                <p className="text-xs text-[#6B7280]">{formatLessonCount(section.lessons?.length)}</p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#4B5563] transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <ul className="divide-y divide-[#F3F4F6]">
                {section.lessons?.map((lesson) => (
                  <li key={lesson._id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      {lesson.isPreview ? (
                        <PlayCircle className="h-4 w-4 shrink-0 text-[#2563EB]" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-[#6B7280]" />
                      )}
                      <span className="text-[#111827]">{lesson.title}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      {lesson.isPreview && (
                        <button
                          type="button"
                          onClick={() => onPreview?.(lesson)}
                          className="text-xs font-medium text-[#2563EB] hover:underline"
                        >
                          <Badge variant="primary">Preview</Badge>
                        </button>
                      )}
                      <span className="font-mono text-xs text-[#6B7280]">
                        {formatDuration(lesson.duration)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
