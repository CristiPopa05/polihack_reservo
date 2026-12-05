import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BottomSheet({ open, onClose, title, subtitle, children, className }) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 flex items-end justify-center bg-foreground/45 backdrop-blur-[2px]"
      style={{ zIndex: 50 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'animate-sheet-up flex max-h-[88%] w-full flex-col rounded-t-3xl border-t border-border bg-card text-card-foreground shadow-2xl',
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center pt-2.5 pb-1">
          <div className="h-1.5 w-11 rounded-full bg-border" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 pt-2 pb-3 border-b border-border">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-extrabold tracking-tight text-foreground">
              {title}
            </h2>
            {subtitle ? (
              <p className="truncate text-xs font-medium text-muted-foreground mt-0.5">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 pb-6">{children}</div>
      </div>
    </div>
  );
}
