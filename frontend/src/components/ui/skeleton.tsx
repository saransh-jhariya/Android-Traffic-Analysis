import { cn } from '@/lib/utils';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg bg-navy-700/50',
        'bg-gradient-to-r from-navy-700/50 via-navy-600/30 to-navy-700/50',
        'bg-[length:200%_100%] animate-shimmer',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
