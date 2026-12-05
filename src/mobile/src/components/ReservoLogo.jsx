export function ReservoLogo({ size = 'md', showWordmark = true }) {
  const boxSize = size === 'lg' ? 'size-14 rounded-3xl' : 'size-10 rounded-2xl';
  const textSize = size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`${boxSize} relative flex shrink-0 items-center justify-center bg-primary shadow-[0_4px_0_var(--primary-lip)]`}
      >
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className={size === 'lg' ? 'size-9' : 'size-6'}
          aria-hidden="true"
        >
          <rect
            x="6"
            y="10"
            width="36"
            height="28"
            rx="7"
            stroke="currentColor"
            strokeWidth="3.2"
            className="text-primary-foreground"
          />
          <line
            x1="24"
            y1="10"
            x2="24"
            y2="38"
            stroke="currentColor"
            strokeWidth="2.8"
            className="text-primary-foreground"
          />
          <circle
            cx="24"
            cy="24"
            r="5.5"
            stroke="currentColor"
            strokeWidth="2.8"
            className="text-primary-foreground"
          />
          <circle cx="37" cy="12" r="5.5" className="fill-accent" />
        </svg>
      </div>
      {showWordmark ? (
        <div className="flex flex-col">
          <span className={`${textSize} font-extrabold leading-none tracking-tight text-foreground`}>
            Reservo
          </span>
          {size === 'lg' ? (
            <span className="mt-1 text-xs font-semibold text-muted-foreground">
              Terenuri sportive • Cluj-Napoca
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
