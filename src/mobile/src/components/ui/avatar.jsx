import { cn } from '@/lib/utils';

export function Avatar({ className, children }) {
  return (
    <div
      className={cn(
        'relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-bold text-secondary-foreground',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AvatarFallback({ className, children }) {
  return (
    <span className={cn('text-xs font-extrabold tracking-tight', className)}>{children}</span>
  );
}
