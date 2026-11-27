import { BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function EmptyState({ icon: Icon = BookOpen, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] bg-white px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F4F6] text-[#4B5563]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-[#4B5563]">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-5" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
