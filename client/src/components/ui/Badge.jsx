import { cn } from '@/utils/cn';

const variants = {
  default: 'bg-[#F3F4F6] text-[#374151]',
  primary: 'bg-[#EFF6FF] text-[#1D4ED8]',
  success: 'bg-[#F0FDF4] text-[#15803D]',
  warning: 'bg-[#FFFBEB] text-[#B45309]',
  danger: 'bg-[#FEF2F2] text-[#B91C1C]',
  accent: 'bg-[#F0FDFA] text-[#0F766E]',
};

export function Badge({ variant = 'default', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
