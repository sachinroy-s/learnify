import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this data. Please try again.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-6 py-12 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#DC2626]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      {message && <p className="mt-1 max-w-md text-sm text-[#4B5563]">{message}</p>}
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-5 bg-white">
          Retry
        </Button>
      )}
    </div>
  );
}
