import { useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  MapPin,
  Minus,
  Plus,
  Shield,
  Users,
  Wallet,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { DAYS } from '@/data/clujMockData';
import { cn } from '@/lib/utils';

export function VenueScheduleSheet({
  venue,
  initialDayId = 'azi',
  initialSlotId = null,
  open,
  onClose,
  onConfirmBooking,
  onJoinWaitlist,
  waitlistIds,
}) {
  const [selectedDay, setSelectedDay] = useState(initialDayId);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [paymentMode, setPaymentMode] = useState('split');
  const [playersCount, setPlayersCount] = useState(10);
  const [leaveOpenSpots, setLeaveOpenSpots] = useState(false);
  const [openSpotsCount, setOpenSpotsCount] = useState(2);

  useEffect(() => {
    if (venue && open) {
      setSelectedDay(initialDayId || 'azi');
      if (initialSlotId && venue.slots.some((s) => s.id === initialSlotId)) {
        setSelectedSlotId(initialSlotId);
      } else {
        const firstFree = venue.slots.find((s) => s.status === 'free');
        setSelectedSlotId(firstFree ? firstFree.id : venue.slots[0]?.id ?? null);
      }
      setPaymentMode('split');
      setPlayersCount(venue.format.includes('6v6') ? 12 : 10);
      setLeaveOpenSpots(false);
      setOpenSpotsCount(2);
    }
  }, [venue, open, initialDayId, initialSlotId]);

  if (!venue) return null;

  const selectedSlot = venue.slots.find((s) => s.id === selectedSlotId) ?? null;
  const activeDayObj = DAYS.find((d) => d.id === selectedDay) ?? DAYS[0];
  const isOccupied = selectedSlot?.status === 'occupied';
  const alreadyOnWaitlist = selectedSlot
    ? waitlistIds.includes(`${venue.id}-${selectedDay}-${selectedSlot.time}`)
    : false;

  const splitPrice = selectedSlot ? Math.ceil(selectedSlot.price / playersCount) : 0;

  const handleBook = () => {
    if (!selectedSlot || isOccupied) return;
    onConfirmBooking({
      venue,
      slot: selectedSlot,
      day: activeDayObj,
      paymentMode,
      playersCount: paymentMode === 'split' ? playersCount : 1,
      pricePerPlayer: paymentMode === 'split' ? splitPrice : selectedSlot.price,
      leaveOpenSpots,
      openSpotsCount: leaveOpenSpots ? openSpotsCount : 0,
    });
    onClose();
  };

  const handleWaitlist = () => {
    if (!selectedSlot || !isOccupied) return;
    onJoinWaitlist({
      venue,
      slot: selectedSlot,
      day: activeDayObj,
    });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={venue.name}
      subtitle={`${venue.address} • ${venue.surface}`}
    >
      <div className="flex flex-col gap-4">
        {/* Colorful Venue Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="primary">{venue.format}</Badge>
          <Badge variant="sky">{venue.covered ? 'Balon încălzit' : 'Aer liber'}</Badge>
          <Badge variant="amber">★ {venue.rating}</Badge>
          <Badge variant="outline">
            <MapPin className="size-3" />
            {venue.area}
          </Badge>
        </div>

        {/* Day selector */}
        <div className="grid grid-cols-4 gap-2">
          {DAYS.map((day) => {
            const active = selectedDay === day.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDay(day.id)}
                className={cn(
                  'flex flex-col items-center rounded-2xl border-2 py-2 text-center transition-all cursor-pointer',
                  active
                    ? 'border-sport-blue-lip border-b-4 bg-sport-blue text-[#FDFCFB]'
                    : 'border-border bg-background text-muted-foreground hover:border-sky',
                )}
              >
                <span className="text-xs font-extrabold">{day.label}</span>
                <span className="text-[10px] font-bold opacity-85">{day.date}</span>
              </button>
            );
          })}
        </div>

        {/* Time slots grid */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-foreground">Alege intervalul orar</span>
            <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-full bg-sky" />
                Liber
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2.5 rounded-full bg-coral" />
                Ocupat (Coadă)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {venue.slots.map((slot) => {
              const isSelected = slot.id === selectedSlotId;
              const free = slot.status === 'free';
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedSlotId(slot.id)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-2.5 transition-all cursor-pointer tabular-nums',
                    free &&
                      isSelected &&
                      'border-sky-lip border-b-4 bg-sky text-[#0F2433]',
                    free &&
                      !isSelected &&
                      'border-sky/40 bg-sky-soft/75 text-sky-soft-foreground hover:border-sky',
                    !free &&
                      isSelected &&
                      'border-coral-lip border-b-4 bg-coral text-[#FDFCFB]',
                    !free &&
                      !isSelected &&
                      'border-coral/35 bg-coral-soft/65 text-coral-soft-foreground hover:border-coral',
                  )}
                >
                  <span className="text-sm font-extrabold leading-none">{slot.time}</span>
                  <span className="mt-1 text-[11px] font-bold leading-none opacity-90">
                    {free ? `${slot.price} RON` : `Coadă (${slot.waitlistCount})`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <Separator />

        {/* Selected Slot Action Area */}
        {selectedSlot ? (
          isOccupied ? (
            <div className="flex flex-col gap-3 rounded-3xl border-2 border-coral/45 bg-coral-soft/65 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-coral text-[#FDFCFB] shadow-[0_3px_0_var(--coral-lip)]">
                  <BellRing className="size-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-extrabold text-foreground">
                    Slot ocupat ({selectedSlot.time} – {selectedSlot.end})
                  </p>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted-foreground">
                    {selectedSlot.waitlistCount} jucători sunt deja în coadă. Primești notificare instant dacă se eliberează terenul.
                  </p>
                </div>
              </div>

              <Button
                variant={alreadyOnWaitlist ? 'secondary' : 'coral'}
                size="default"
                className="w-full"
                disabled={alreadyOnWaitlist}
                onClick={handleWaitlist}
              >
                {alreadyOnWaitlist ? (
                  <>
                    <Check />
                    Ești deja în coadă
                  </>
                ) : (
                  <>
                    <BellRing />
                    Intră în coadă
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {/* Payment mode toggle */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-extrabold text-foreground">Mod de plată</span>
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('split')}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer',
                      paymentMode === 'split'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Users className="size-3.5 text-amber" />
                    Împarte cu echipa
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('full')}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer',
                      paymentMode === 'full'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Wallet className="size-3.5 text-primary" />
                    Plată integrală
                  </button>
                </div>
              </div>

              {paymentMode === 'split' ? (
                <div className="flex items-center justify-between rounded-2xl border-2 border-amber/35 bg-amber-soft/50 px-4 py-3">
                  <div>
                    <p className="text-xs font-extrabold text-foreground">Împarte la jucători</p>
                    <p className="text-xs font-extrabold text-amber-soft-foreground tabular-nums">
                      {splitPrice} RON / jucător
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlayersCount((n) => Math.max(4, n - 1))}
                      aria-label="Scade numărul de jucători"
                      className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground cursor-pointer active:scale-95"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="w-7 text-center text-sm font-extrabold tabular-nums">
                      {playersCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPlayersCount((n) => Math.min(14, n + 1))}
                      aria-label="Crește numărul de jucători"
                      className="flex size-9 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground cursor-pointer active:scale-95"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Open spots toggle */}
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-peach/35 bg-peach-soft/40 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-foreground">Lasă locuri libere</p>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Apare automat în tab-ul Meciuri ca să completați echipa.
                    </p>
                  </div>
                  <Switch
                    checked={leaveOpenSpots}
                    onCheckedChange={setLeaveOpenSpots}
                    ariaLabel="Lasă locuri libere pentru alți jucători"
                  />
                </div>

                {leaveOpenSpots ? (
                  <div className="flex items-center justify-between border-t border-border pt-2.5">
                    <span className="text-xs font-bold text-foreground">Locuri libere deschise</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenSpotsCount((n) => Math.max(1, n - 1))}
                        aria-label="Scade locurile libere"
                        className="flex size-8 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground cursor-pointer"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-extrabold text-accent tabular-nums">
                        {openSpotsCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenSpotsCount((n) => Math.min(6, n + 1))}
                        aria-label="Crește locurile libere"
                        className="flex size-8 items-center justify-center rounded-xl border-2 border-border bg-card text-foreground cursor-pointer"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Booking Summary + 3D CTA */}
              <div className="flex flex-col gap-3 rounded-3xl border-2 border-primary/30 bg-primary-soft/50 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5 text-primary" />
                    {activeDayObj.fullLabel} • {selectedSlot.time}–{selectedSlot.end}
                  </span>
                  <span className="inline-flex items-center gap-1 text-primary-soft-foreground">
                    <Shield className="size-3.5" />
                    Instant
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-extrabold text-foreground">
                    {paymentMode === 'split' ? 'Partea ta acum' : 'Total rezervare'}
                  </span>
                  <div className="text-right tabular-nums">
                    <span className="text-xl font-extrabold text-foreground">
                      {paymentMode === 'split' ? splitPrice : selectedSlot.price} RON
                    </span>
                    {paymentMode === 'split' ? (
                      <span className="ml-1.5 text-xs font-bold text-muted-foreground">
                        din {selectedSlot.price} RON
                      </span>
                    ) : null}
                  </div>
                </div>

                <Button variant="accent" size="lg" className="w-full" onClick={handleBook}>
                  {paymentMode === 'split'
                    ? `Rezervă • ${splitPrice} RON / jucător`
                    : `Rezervă terenul • ${selectedSlot.price} RON`}
                </Button>
              </div>
            </div>
          )
        ) : null}
      </div>
    </BottomSheet>
  );
}
