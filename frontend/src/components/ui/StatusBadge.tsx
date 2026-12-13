import React from 'react';
import { cn } from '../../utils/cn';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info' | 'brand';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  brand: 'bg-[#FFF5EC] text-[#B45309] border-[#FDE6D0]',
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
  children?: React.ReactNode;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  className,
  children,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
      {label}
    </span>
  );
};
