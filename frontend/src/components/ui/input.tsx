import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-navy-600/50 bg-navy-900/80 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-500',
          'transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/50',
          'hover:border-navy-500/50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
