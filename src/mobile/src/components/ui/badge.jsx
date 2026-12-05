import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold leading-none transition-colors [&_svg]:size-3.5',
  {
    variants: {
      variant: {
        primary: 'bg-primary-soft text-primary-soft-foreground',
        blue: 'bg-sport-blue-soft text-sport-blue-soft-foreground',
        sky: 'bg-sky-soft text-sky-soft-foreground',
        accent: 'bg-accent text-accent-foreground',
        peach: 'bg-peach-soft text-peach-soft-foreground',
        amber: 'bg-amber-soft text-amber-soft-foreground',
        violet: 'bg-violet-soft text-violet-soft-foreground',
        coral: 'bg-coral-soft text-coral-soft-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
        outline: 'border border-border bg-card text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  },
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
