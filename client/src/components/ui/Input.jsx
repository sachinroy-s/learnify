import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

export const Input = forwardRef(({ className, error, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-md border bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50',
      error ? 'border-[#DC2626]' : 'border-[#E5E7EB]',
      className
    )}
    {...props}
  />
));

Input.displayName = 'Input';
