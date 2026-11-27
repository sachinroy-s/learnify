import { forwardRef } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-xs',
        secondary: 'bg-[#F3F4F6] text-[#111827] hover:bg-[#E5E7EB]',
        outline: 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]',
        ghost: 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]',
        destructive: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4',
        lg: 'h-11 px-6 text-base',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export const Button = forwardRef(({ className, variant, size, isLoading, children, disabled, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled || isLoading}
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  >
    {isLoading && (
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
    )}
    {children}
  </button>
));

Button.displayName = 'Button';
