import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-extrabold tracking-tight transition-all duration-100 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        accent:
          'bg-accent text-accent-foreground border-b-4 border-accent-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        primary:
          'bg-primary text-primary-foreground border-b-4 border-primary-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        blue:
          'bg-sport-blue text-accent-foreground border-b-4 border-sport-blue-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        sky:
          'bg-sky text-[#102030] border-b-4 border-sky-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        violet:
          'bg-violet text-accent-foreground border-b-4 border-violet-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        coral:
          'bg-coral text-accent-foreground border-b-4 border-coral-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        amber:
          'bg-amber text-[#18202C] border-b-4 border-amber-lip hover:brightness-[1.03] active:border-b-0 active:translate-y-1',
        secondary:
          'bg-secondary text-secondary-foreground border-2 border-border border-b-4 hover:bg-muted active:border-b-2 active:translate-y-0.5',
        outline:
          'bg-card text-foreground border-2 border-border border-b-4 hover:bg-secondary active:border-b-2 active:translate-y-0.5',
        ghost:
          'text-muted-foreground hover:bg-secondary hover:text-foreground active:scale-[0.98]',
      },
      size: {
        default: 'min-h-12 px-5 py-3 text-sm rounded-2xl',
        lg: 'min-h-13 px-6 py-3.5 text-base rounded-2xl',
        sm: 'min-h-10 px-4 py-2 text-xs rounded-xl',
        pill: 'min-h-12 px-6 py-3 text-sm rounded-full',
        icon: 'size-11 rounded-2xl',
      },
    },
    defaultVariants: {
      variant: 'accent',
      size: 'default',
    },
  },
);

export function Button({ className, variant, size, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { buttonVariants };
