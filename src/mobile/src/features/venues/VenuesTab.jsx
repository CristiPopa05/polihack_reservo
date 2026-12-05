import { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Dribbble,
  Flame,
  Goal,
  List,
  Map as MapIcon,
  MapPin,
  Sparkles,
  Star,
  Target,
  Trophy,
  Umbrella,
  Users,
  Volleyball,
} from 'lucide-react';
import { ClujMap } from '@/features/venues/ClujMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DAYS, SPORTS } from '@/data/clujMockData';
import { cn } from '@/lib/utils';

const SPORT_META = {
  fotbal: {
    icon: Goal,
    tileClass: 'bg-primary text-[#FDFCFB] border-primary-lip',
    softClass: 'bg-primary-soft text-primary-soft-foreground border-primary/40',
  },
  padel: {
    icon: Target,
    tileClass: 'bg-sky text-[#102433] border-sky-lip',
    softClass: 'bg-sky-soft text-sky-soft-foreground border-sky/40',
  },
  tenis: {
    icon: CircleDot,
    tileClass: 'bg-amber text-[#18202C] border-amber-lip',
    softClass: 'bg-amber-soft text-amber-soft-foreground border-amber/40',
  },
  baschet: {
    icon: Dribbble,
    tileClass: 'bg-accent text-[#FDFCFB] border-accent-lip',
    softClass: 'bg-peach-soft text-peach-soft-foreground border-accent/35',
  },
  volei: {
    icon: Volleyball,
    tileClass: 'bg-violet text-[#FDFCFB] border-violet-lip',
    softClass: 'bg-violet-soft text-violet-soft-foreground border-violet/35',
  },
};

export function VenuesTab({
  venues,
  darkMode,
  openMatchesCount,
  waitlistCount,
  competitionsCount,
  onOpenVenue,
  onQuickWaitlist,
  onNavigateTab,
  onShowToast,
}) {
  const [viewMode, setViewMode] = useState('list');
  const [selectedSport, setSelectedSport] = useState('fotbal');
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedVenueId, setSelectedVenueId] = useState(venues[0]?.id ?? null);
  const venuesSectionRef = useRef(null);

  const selectedDay = DAYS[selectedDayIndex] ?? DAYS[0];
  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? venues[0];

  const handleSportPick = (sport) => {
    if (sport.active) {
      setSelectedSport(sport.id);
      return;
    }
    onShowToast?.({
      type: 'info',
      title: `${sport.label} — disponibil în curând`,
      description: 'În Cluj-Napoca ai acum 5 baze active de Fotbal. Urmează Padel, Tenis, Baschet și Volei!',
    });
  };

  const handleOpenMapQuick = () => {
    setViewMode('map');
    window.requestAnimationFrame(() => {
      venuesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handlePrevDay = () => {
    setSelectedDayIndex((idx) => (idx > 0 ? idx - 1 : DAYS.length - 1));
  };

  const handleNextDay = () => {
    setSelectedDayIndex((idx) => (idx < DAYS.length - 1 ? idx + 1 : 0));
  };

  return (
    <div className="flex flex-col gap-5 px-4 pt-3.5 pb-24">
      {/* 1. Gamified Top Bar (Duolingo + Geotrivia) */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleOpenMapQuick}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-primary/30 bg-primary-soft px-3 py-1.5 text-xs font-extrabold text-primary-soft-foreground cursor-pointer transition-transform active:scale-95"
        >
          <MapPin className="size-3.5 text-primary" />
          <span>Cluj-Napoca</span>
        </button>

        <div className="flex items-center gap-1.5">
          {/* Streak chip */}
          <button
            type="button"
            onClick={() =>
              onShowToast?.({
                type: 'success',
                title: 'Serie activă: 3 săptămâni la rând!',
                description: 'Ai jucat în fiecare săptămână luna aceasta. Continuă tot așa!',
              })
            }
            className="inline-flex items-center gap-1 rounded-full border-2 border-amber/40 bg-amber-soft px-2.5 py-1.5 text-xs font-extrabold text-amber-soft-foreground tabular-nums cursor-pointer active:scale-95"
          >
            <Flame className="size-3.5 fill-accent text-accent" />
            <span>3</span>
          </button>

          {/* Next match countdown */}
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="inline-flex items-center gap-1 rounded-full border-2 border-sky/40 bg-sky-soft px-2.5 py-1.5 text-xs font-extrabold text-sky-soft-foreground tabular-nums cursor-pointer active:scale-95"
            title="Timp până la următorul tău meci"
          >
            <Clock className="size-3.5 text-sport-blue" />
            <span>2h 40m</span>
          </button>

          {/* Notifications bell */}
          <button
            type="button"
            onClick={() =>
              onShowToast?.({
                type: 'waitlist',
                title: '2 notificări recente',
                description: 'Ești pe locul #2 în coadă la Gheorgheni (18:00) și mai ai 3 colegi de confirmat split payment.',
              })
            }
            aria-label="Notificări"
            className="relative flex size-9 items-center justify-center rounded-2xl border-2 border-border bg-card text-foreground cursor-pointer active:scale-95"
          >
            <Bell className="size-4" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-coral ring-2 ring-card" />
          </button>
        </div>
      </div>

      {/* 2. Wolt-style Colorful Multi-Sport Categories Row */}
      <div className="flex items-start gap-2.5 overflow-x-auto no-scrollbar pb-1">
        {SPORTS.map((sport) => {
          const meta = SPORT_META[sport.id] ?? SPORT_META.fotbal;
          const Icon = meta.icon;
          const isSelected = selectedSport === sport.id;

          return (
            <button
              key={sport.id}
              type="button"
              onClick={() => handleSportPick(sport)}
              className="flex shrink-0 flex-col items-center gap-1.5 cursor-pointer group"
            >
              <div
                className={cn(
                  'relative flex size-[62px] items-center justify-center rounded-2xl border-2 border-b-4 transition-all duration-100 group-active:border-b-0 group-active:translate-y-1',
                  isSelected ? meta.tileClass : meta.softClass,
                )}
              >
                <Icon className="size-6" strokeWidth={2.3} />
                {sport.soon ? (
                  <span className="absolute -top-1.5 -right-1 rounded-full border border-border bg-card px-1.5 py-0.5 text-[9px] font-extrabold text-muted-foreground shadow-xs">
                    Curând
                  </span>
                ) : (
                  <span className="absolute -top-1.5 -right-1 rounded-full bg-[#D9F99D] px-1.5 py-0.5 text-[9px] font-extrabold text-[#14302E] shadow-xs">
                    Activ
                  </span>
                )}
              </div>
              <span
                className={cn(
                  'text-xs leading-none',
                  isSelected ? 'font-extrabold text-foreground' : 'font-bold text-muted-foreground',
                )}
              >
                {sport.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Wolt-style Vibrant Split-Payment Steps Banner */}
      <div className="relative overflow-hidden rounded-3xl border-b-4 border-[#4C1D95] bg-gradient-to-br from-[#7E22CE] via-[#6333EA] to-[#2563EB] p-4 text-[#FDFCFB] shadow-[0_10px_24px_rgba(99,51,234,0.22)]">
        <div className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-[#FACC15]/20 blur-md" />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-2.5 py-1 text-[11px] font-extrabold text-[#18202C]">
            <Sparkles className="size-3" />
            Fără cash pe teren
          </div>
          <span className="text-[11px] font-bold text-[#E0E7FF]">Split Payment</span>
        </div>

        <h2 className="relative z-10 mt-2.5 text-base font-extrabold leading-snug tracking-tight text-[#FDFCFB]">
          Împarte plata cu echipa în 3 pași
        </h2>

        <div className="relative z-10 mt-3 grid grid-cols-3 gap-1.5">
          <div className="rounded-2xl bg-[#FDFCFB]/15 px-2.5 py-2 backdrop-blur-xs">
            <span className="text-[10px] font-extrabold text-[#FDE047]">1. Rezervi</span>
            <p className="mt-0.5 text-[11px] font-semibold leading-tight text-[#F5F7FF]">
              Alegi ora liberă
            </p>
          </div>
          <div className="rounded-2xl bg-[#FDFCFB]/15 px-2.5 py-2 backdrop-blur-xs">
            <span className="text-[10px] font-extrabold text-[#FDE047]">2. Dai link</span>
            <p className="mt-0.5 text-[11px] font-semibold leading-tight text-[#F5F7FF]">
              Pe grupul echipei
            </p>
          </div>
          <div className="rounded-2xl bg-[#FDFCFB]/15 px-2.5 py-2 backdrop-blur-xs">
            <span className="text-[10px] font-extrabold text-[#FDE047]">3. Plată split</span>
            <p className="mt-0.5 text-[11px] font-semibold leading-tight text-[#F5F7FF]">
              Fiecare partea lui
            </p>
          </div>
        </div>
      </div>

      {/* 4. Geotrivia-style 2x2 Tactile 3D Quick Actions Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleOpenMapQuick}
          className="flex flex-col justify-between rounded-3xl border-b-4 border-sky-lip bg-sky p-4 text-left text-[#0F2433] transition-all duration-100 cursor-pointer active:border-b-0 active:translate-y-1"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#FDFCFB]/80 text-[#0284C7]">
              <MapIcon className="size-5" strokeWidth={2.4} />
            </span>
            <span className="rounded-full bg-[#0F2433]/12 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
              {venues.length} baze
            </span>
          </div>
          <div className="mt-3">
            <p className="text-sm font-extrabold leading-tight">Hartă Cluj</p>
            <p className="mt-0.5 text-[11px] font-bold opacity-80">Prețuri live pe pin</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('matches')}
          className="flex flex-col justify-between rounded-3xl border-b-4 border-accent-lip bg-accent p-4 text-left text-[#FDFCFB] transition-all duration-100 cursor-pointer active:border-b-0 active:translate-y-1"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#FDFCFB]/20 text-[#FDFCFB]">
              <Users className="size-5" strokeWidth={2.4} />
            </span>
            <span className="rounded-full bg-[#FDFCFB]/22 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
              {openMatchesCount} meciuri
            </span>
          </div>
          <div className="mt-3">
            <p className="text-sm font-extrabold leading-tight">Locuri libere</p>
            <p className="mt-0.5 text-[11px] font-bold text-[#FFEDD5]">Intră la joc azi</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onQuickWaitlist}
          className="flex flex-col justify-between rounded-3xl border-b-4 border-coral-lip bg-coral p-4 text-left text-[#FDFCFB] transition-all duration-100 cursor-pointer active:border-b-0 active:translate-y-1"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#FDFCFB]/22 text-[#FDFCFB]">
              <BellRing className="size-5" strokeWidth={2.4} />
            </span>
            <span className="rounded-full bg-[#FDFCFB]/22 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
              {waitlistCount} active
            </span>
          </div>
          <div className="mt-3">
            <p className="text-sm font-extrabold leading-tight">Coadă rapidă</p>
            <p className="mt-0.5 text-[11px] font-bold text-[#FFE4E6]">Alerte slot eliberat</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('competitions')}
          className="flex flex-col justify-between rounded-3xl border-b-4 border-violet-lip bg-violet p-4 text-left text-[#FDFCFB] transition-all duration-100 cursor-pointer active:border-b-0 active:translate-y-1"
        >
          <div className="flex items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#FDFCFB]/20 text-[#FDFCFB]">
              <Trophy className="size-5" strokeWidth={2.4} />
            </span>
            <span className="rounded-full bg-[#FDFCFB]/22 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
              {competitionsCount} cupe
            </span>
          </div>
          <div className="mt-3">
            <p className="text-sm font-extrabold leading-tight">Turnee</p>
            <p className="mt-0.5 text-[11px] font-bold text-[#F3E8FF]">Baze & Cupe ONG</p>
          </div>
        </button>
      </div>

      {/* 5. Playtomic-style „Terenuri disponibile” Section */}
      <section ref={venuesSectionRef} className="flex flex-col gap-3 scroll-mt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground">
            Terenuri disponibile
          </h2>

          {/* Listă / Hartă Cluj Toggle */}
          <div className="flex items-center rounded-2xl border-2 border-border bg-secondary p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer',
                viewMode === 'list'
                  ? 'bg-card text-sport-blue shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="size-3.5" />
              Listă
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={cn(
                'flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer',
                viewMode === 'map'
                  ? 'bg-card text-sky-soft-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <MapIcon className="size-3.5" />
              Hartă Cluj
            </button>
          </div>
        </div>

        {/* Playtomic Date Stepper < Azi, 5 Dec > */}
        <div className="flex items-center justify-between rounded-2xl border-2 border-border bg-card px-2 py-1.5">
          <button
            type="button"
            onClick={handlePrevDay}
            aria-label="Ziua anterioară"
            className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground cursor-pointer active:scale-95"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <span className="text-sm font-extrabold text-foreground">
              {selectedDay.fullLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleNextDay}
            aria-label="Ziua următoare"
            className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground cursor-pointer active:scale-95"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {viewMode === 'map' ? (
          <div className="flex flex-col gap-3">
            <div className="h-[265px] w-full">
              <ClujMap
                venues={venues}
                selectedVenueId={selectedVenue?.id}
                onSelectVenue={setSelectedVenueId}
                darkMode={darkMode}
              />
            </div>

            {selectedVenue ? (
              <Card className="border-2 border-sky/50 p-4 shadow-[0_8px_22px_rgba(56,189,248,0.14)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="sky">
                        {selectedVenue.slots.filter((s) => s.status === 'free').length} opțiuni •{' '}
                        {selectedVenue.hoursRange}
                      </Badge>
                      <Badge variant="amber">
                        <Star className="size-3 fill-current" />
                        {selectedVenue.rating}
                      </Badge>
                    </div>
                    <h3 className="mt-2 truncate text-base font-extrabold text-foreground">
                      {selectedVenue.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                      {selectedVenue.area} • {selectedVenue.surface} • {selectedVenue.distanceKm} km
                    </p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-lg font-extrabold text-foreground">
                      {selectedVenue.pricePerHour} RON
                    </p>
                    <p className="text-[11px] font-bold text-muted-foreground">/ oră</p>
                  </div>
                </div>

                <Button
                  variant="accent"
                  size="default"
                  className="mt-3.5 w-full"
                  onClick={() => onOpenVenue(selectedVenue, selectedDay.id)}
                >
                  Vezi orele disponibile
                  <ChevronRight />
                </Button>
              </Card>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {venues.map((venue) => {
              const freeSlots = venue.slots.filter((s) => s.status === 'free');
              const occupiedWithQueue = venue.slots.filter((s) => s.status === 'occupied').length;

              return (
                <Card
                  key={venue.id}
                  onClick={() => onOpenVenue(venue, selectedDay.id)}
                  className="cursor-pointer border-2 border-border p-4 transition-all hover:border-sky/70 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="sky" className="tabular-nums">
                          {freeSlots.length} {freeSlots.length === 1 ? 'opțiune' : 'opțiuni'} •{' '}
                          {venue.hoursRange}
                        </Badge>
                        {venue.covered ? (
                          <Badge variant="blue">
                            <Umbrella className="size-3" />
                            Balon
                          </Badge>
                        ) : null}
                      </div>

                      <h3 className="mt-2 truncate text-base font-extrabold tracking-tight text-foreground">
                        {venue.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                        <span>{venue.area}</span>
                        <span>•</span>
                        <span>{venue.surface}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-soft-foreground">
                          <Star className="size-3 fill-amber text-amber" />
                          {venue.rating}
                        </span>
                      </p>
                    </div>

                    <div className="text-right tabular-nums shrink-0">
                      <p className="text-base font-extrabold text-foreground">
                        {venue.pricePerHour} RON
                      </p>
                      <p className="text-[11px] font-bold text-muted-foreground">/ oră</p>
                    </div>
                  </div>

                  {/* Quick clickable preview of slots */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {venue.slots.slice(0, 4).map((slot) => (
                        <span
                          key={slot.id}
                          className={cn(
                            'shrink-0 rounded-xl px-2.5 py-1 text-xs font-extrabold tabular-nums',
                            slot.status === 'free'
                              ? 'bg-sky-soft text-sky-soft-foreground'
                              : 'bg-coral-soft text-coral-soft-foreground',
                          )}
                        >
                          {slot.time}
                        </span>
                      ))}
                    </div>

                    <span className="shrink-0 text-[11px] font-extrabold text-primary">
                      {occupiedWithQueue > 0 ? 'Rezervă / Coadă →' : 'Rezervă →'}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
