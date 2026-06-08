'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-brand-500 text-navy-950 hover:bg-brand-400 hover:shadow-[0_0_20px_rgba(0,212,255,0.3)] active:bg-brand-600 font-semibold',
        destructive:
          'bg-danger-500/10 text-danger-400 border border-danger-500/30 hover:bg-danger-500/20 hover:border-danger-400/50',
        outline:
          'border border-navy-600/50 text-slate-300 hover:bg-navy-700/50 hover:border-brand-500/30 hover:text-brand-400',
        secondary:
          'bg-navy-700/50 text-slate-300 border border-navy-600/30 hover:bg-navy-600/50 hover:text-slate-200',
        ghost:
          'text-slate-400 hover:bg-navy-700/50 hover:text-slate-200',
        link:
          'text-brand-500 underline-offset-4 hover:underline hover:text-brand-400',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-12 rounded-lg px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
