import { cn } from '@/lib/utils';

/**
 * Reusable skeleton placeholder for loading states.
 * Renders a pulsing rounded div — pair with explicit width/height/Tailwind sizing.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted/20', className)}
      {...props}
    />
  );
}
