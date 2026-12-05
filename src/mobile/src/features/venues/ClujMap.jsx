import { cn } from '@/lib/utils';

export function ClujMap({ venues, selectedVenueId, onSelectVenue, darkMode }) {
  const landBg = darkMode ? '#182130' : '#EFECE4';
  const parkFill = darkMode ? '#18332F' : '#D5ECE4';
  const riverStroke = darkMode ? '#164662' : '#9AD9F5';
  const roadMajor = darkMode ? '#2A364B' : '#FDFCFB';
  const roadMinor = darkMode ? '#212B3D' : '#E4DFD4';
  const labelColor = darkMode ? '#8799B5' : '#6F7A8D';

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border-2 border-sky/40 bg-sky-soft/40 select-none">
      <svg
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-label="Hartă interactivă Cluj-Napoca"
      >
        <rect width="400" height="320" fill={landBg} />

        {/* Urban blocks */}
        <g opacity={darkMode ? '0.45' : '0.68'}>
          <rect x="24" y="178" width="90" height="52" rx="12" fill={roadMinor} />
          <rect x="132" y="124" width="110" height="50" rx="14" fill={roadMinor} />
          <rect x="262" y="142" width="108" height="64" rx="14" fill={roadMinor} />
          <rect x="150" y="208" width="105" height="62" rx="14" fill={roadMinor} />
          <rect x="115" y="34" width="92" height="48" rx="12" fill={roadMinor} />
        </g>

        {/* Cluj Parks */}
        <ellipse cx="164" cy="130" rx="34" ry="18" fill={parkFill} />
        <ellipse cx="182" cy="86" rx="30" ry="14" fill={parkFill} />
        <ellipse cx="322" cy="162" rx="46" ry="26" fill={parkFill} />
        <ellipse cx="98" cy="134" rx="28" ry="14" fill={parkFill} />
        <ellipse cx="86" cy="218" rx="30" ry="16" fill={parkFill} />

        {/* Lacul Gheorgheni */}
        <ellipse cx="348" cy="136" rx="18" ry="9" fill={riverStroke} />

        {/* Someșul Mic */}
        <path
          d="M -10 158 C 48 154, 86 138, 146 122 C 198 108, 246 104, 304 84 C 344 70, 376 54, 412 40"
          fill="none"
          stroke={riverStroke}
          strokeWidth="15"
          strokeLinecap="round"
        />

        {/* Minor streets */}
        <g stroke={roadMinor} strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M 65 62 L 82 260" />
          <path d="M 140 148 L 222 296" />
          <path d="M 244 96 L 288 278" />
          <path d="M 30 202 L 365 222" />
          <path d="M 100 94 L 360 108" />
        </g>

        {/* Main arteries */}
        <g stroke={roadMajor} strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -8 222 Q 88 192, 185 145 T 396 112" />
          <path d="M 185 145 L 194 246 L 296 242" />
          <path d="M 185 145 L 320 182 L 388 205" />
          <path d="M 118 24 L 166 116 L 185 145" />
          <path d="M 48 122 Q 112 118, 166 116" />
        </g>

        {/* District Labels */}
        <g
          fill={labelColor}
          fontSize="10"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="0.01em"
        >
          <text x="196" y="142">Centru</text>
          <text x="58" y="246">Mănăștur</text>
          <text x="156" y="264">Zorilor</text>
          <text x="292" y="204">Gheorgheni</text>
          <text x="98" y="98">Grigorescu</text>
          <text x="202" y="74">Gruia</text>
        </g>
      </svg>

      {/* Top-left map badge */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-sky/40 bg-card/95 px-3 py-1 text-[11px] font-extrabold text-sky-soft-foreground shadow-sm backdrop-blur-sm">
        <span className="size-2 rounded-full bg-sky" />
        Cluj-Napoca • {venues.length} baze
      </div>

      {/* Clickable Price Pins */}
      {venues.map((venue) => {
        const isSelected = venue.id === selectedVenueId;
        const freeCount = venue.slots.filter((s) => s.status === 'free').length;

        return (
          <button
            key={venue.id}
            type="button"
            onClick={() => onSelectVenue(venue.id)}
            style={{
              left: `${venue.mapPos.x}%`,
              top: `${venue.mapPos.y}%`,
            }}
            className={cn(
              'absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105',
            )}
            aria-label={`${venue.name}, ${venue.pricePerHour} RON pe oră`}
          >
            <div
              className={cn(
                'relative flex items-center gap-1 rounded-full border-2 border-b-4 px-2.5 py-1 text-xs font-extrabold tabular-nums shadow-md transition-all',
                isSelected
                  ? 'border-sport-blue-lip bg-sport-blue text-[#FDFCFB]'
                  : 'border-sky-lip/60 bg-card text-foreground',
              )}
            >
              <span>{venue.pricePerHour} lei</span>
              {freeCount > 0 ? (
                <span
                  className={cn(
                    'size-2 rounded-full',
                    isSelected ? 'bg-[#D9F99D]' : 'bg-primary',
                  )}
                />
              ) : null}
              <span
                className={cn(
                  'absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2',
                  isSelected
                    ? 'border-sport-blue-lip bg-sport-blue'
                    : 'border-sky-lip/60 bg-card',
                )}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
