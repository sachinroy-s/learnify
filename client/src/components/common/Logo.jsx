import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2 font-bold tracking-tight text-[#111827]">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
        <GraduationCap className={iconSize} />
      </span>
      <span className={textSize}>Learnify</span>
    </Link>
  );
}
