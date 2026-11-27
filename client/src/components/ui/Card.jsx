import { cn } from '@/utils/cn';

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn('rounded-lg border border-[#E5E7EB] bg-white shadow-xs', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return <div className={cn('p-5 pb-3', className)}>{children}</div>;
}

export function CardContent({ className, children }) {
  return <div className={cn('p-5 pt-0', className)}>{children}</div>;
}
