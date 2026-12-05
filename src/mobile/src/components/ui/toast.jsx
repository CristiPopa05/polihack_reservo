import { CheckCircle2, BellRing, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ToastBanner({ toast }) {
  if (!toast) return null;

  const Icon =
    toast.type === 'waitlist'
      ? BellRing
      : toast.type === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div
      className="pointer-events-none absolute top-3 right-3 left-3"
      style={{ zIndex: 60 }}
      aria-live="polite"
    >
      <div
        className={cn(
          'animate-toast-drop pointer-events-auto flex items-start gap-3 rounded-2xl border-2 px-4 py-3 shadow-lg',
          toast.type === 'waitlist'
            ? 'border-coral/50 bg-card text-foreground'
            : toast.type === 'info'
              ? 'border-violet/45 bg-card text-foreground'
              : 'border-primary/45 bg-card text-foreground',
        )}
      >
        <div
          className={cn(
            'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl',
            toast.type === 'waitlist'
              ? 'bg-coral-soft text-coral-soft-foreground'
              : toast.type === 'info'
                ? 'bg-violet-soft text-violet-soft-foreground'
                : 'bg-primary-soft text-primary-soft-foreground',
          )}
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-snug text-foreground">{toast.title}</p>
          {toast.description ? (
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted-foreground">
              {toast.description}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
