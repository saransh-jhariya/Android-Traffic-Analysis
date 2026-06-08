import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-navy-600/30 bg-navy-700/50 text-slate-300',
        critical: 'border-red-400/30 bg-red-400/10 text-red-400',
        high: 'border-orange-400/30 bg-orange-400/10 text-orange-400',
        medium: 'border-amber-400/30 bg-amber-400/10 text-amber-400',
        low: 'border-blue-400/30 bg-blue-400/10 text-blue-400',
        info: 'border-slate-400/30 bg-slate-400/10 text-slate-400',
        success: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-400',
        warning: 'border-amber-400/30 bg-amber-400/10 text-amber-400',
        danger: 'border-red-400/30 bg-red-400/10 text-red-400',
        brand: 'border-brand-500/30 bg-brand-500/10 text-brand-400',
        pii: 'border-rose-400/30 bg-rose-400/10 text-rose-400',
        auth: 'border-amber-400/30 bg-amber-400/10 text-amber-400',
        tracker: 'border-purple-400/30 bg-purple-400/10 text-purple-400',
        api: 'border-blue-400/30 bg-blue-400/10 text-blue-400',
        sensitive: 'border-red-400/30 bg-red-400/10 text-red-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
