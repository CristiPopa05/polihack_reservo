import {
  BellRing,
  CalendarClock,
  Check,
  Clock,
  Flame,
  LayoutGrid,
  LogOut,
  Moon,
  Send,
  Star,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export function ProfileTab({
  user,
  loggingOut,
  bookings,
  waitlist,
  darkMode,
  onToggleDarkMode,
  onRemoveWaitlist,
  onOpenAdminPreview,
  onLogout,
  onShowToast,
}) {
  return (
    <div className="flex flex-col gap-5 px-4 pt-4 pb-24">
      {/* Gamified Player Profile Header */}
      <Card className="overflow-hidden border-2 border-sport-blue/25">
        <div className="bg-gradient-to-r from-[#0D9488] to-[#2563EB] p-4 text-[#FDFCFB]">
          <div className="flex items-center gap-3.5">
            <Avatar className="size-14 border-2 border-[#D9F99D] bg-[#D9F99D] text-[#14302E]">
              <AvatarFallback className="text-base font-extrabold">
                {user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-[#FDFCFB]">
                {user.name}
              </h1>
              <p className="text-xs font-semibold text-[#E0F2FE]">
                {user.email} • Cluj-Napoca
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDFCFB]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FDFCFB]">
                  <Flame className="size-3 fill-[#FACC15] text-[#FACC15]" />
                  Serie 3 săpt.
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#D9F99D] px-2.5 py-0.5 text-[11px] font-extrabold text-[#14302E]">
                  <Star className="size-3 fill-current" />
                  5.0 Fair-play
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-border bg-card py-2.5 text-center">
          <div>
            <p className="text-base font-extrabold text-foreground tabular-nums">14</p>
            <p className="text-[11px] font-bold text-muted-foreground">Meciuri</p>
          </div>
          <div>
            <p className="text-base font-extrabold text-primary tabular-nums">{bookings.length}</p>
            <p className="text-[11px] font-bold text-muted-foreground">Rezervări</p>
          </div>
          <div>
            <p className="text-base font-extrabold text-coral tabular-nums">{waitlist.length}</p>
            <p className="text-[11px] font-bold text-muted-foreground">În coadă</p>
          </div>
        </div>
      </Card>

      {/* Upcoming Bookings & Split Payment Status */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-foreground">Rezervările mele active</h2>
          <Badge variant="blue" className="tabular-nums">
            {bookings.length}
          </Badge>
        </div>

        <div className="flex flex-col gap-3">
          {bookings.map((booking) => {
            const paidCount = booking.participants.filter((p) => p.paid).length;
            const totalCount = booking.participants.length;
            const paidPct = Math.round((paidCount / totalCount) * 100);
            const isSplit = booking.paymentMode === 'split';

            return (
              <Card
                key={booking.id}
                className={cn(
                  'border-2 p-4',
                  isSplit ? 'border-amber/40' : 'border-primary/35',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={isSplit ? 'amber' : 'primary'}>
                        {isSplit ? 'Split payment' : 'Plătit integral'}
                      </Badge>
                    </div>
                    <h3 className="mt-2 truncate text-base font-extrabold text-foreground">
                      {booking.venueName}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <CalendarClock className="size-3.5 text-sport-blue" />
                      {booking.dateLabel} • {booking.time}
                    </p>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-base font-extrabold text-foreground">
                      {booking.totalPrice} RON
                    </p>
                    <p className="text-[11px] font-bold text-muted-foreground">
                      {isSplit ? `${booking.pricePerPlayer} RON / juc.` : 'achitat'}
                    </p>
                  </div>
                </div>

                {isSplit ? (
                  <div className="mt-3.5 flex flex-col gap-2.5 rounded-2xl border border-amber/35 bg-amber-soft/35 p-3">
                    <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Users className="size-3.5 text-amber-soft-foreground" />
                        Au plătit {paidCount} din {totalCount}
                      </span>
                      <span className="text-amber-soft-foreground">{paidPct}%</span>
                    </div>
                    <Progress value={paidPct} indicatorClassName="bg-amber" />

                    {/* Team payment chips */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {booking.participants.map((person, index) => (
                        <span
                          key={`${booking.id}-${index}`}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold',
                            person.paid
                              ? 'bg-primary-soft text-primary-soft-foreground'
                              : 'bg-coral-soft text-coral-soft-foreground',
                          )}
                        >
                          {person.paid ? (
                            <Check className="size-3" />
                          ) : (
                            <Clock className="size-3" />
                          )}
                          {person.name}
                        </span>
                      ))}
                    </div>

                    {paidCount < totalCount ? (
                      <Button
                        variant="amber"
                        size="sm"
                        className="mt-1 w-full"
                        onClick={() =>
                          onShowToast?.({
                            type: 'success',
                            title: 'Link de plată copiat!',
                            description: `Trimite linkul pe grupul echipei celor ${totalCount - paidCount} colegi rămași.`,
                          })
                        }
                      >
                        <Send />
                        Trimite link celor {totalCount - paidCount} colegi
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Coral Waitlist Alerts */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-foreground">Alerte de Coadă (Waitlist)</h2>
          <Badge variant="coral" className="tabular-nums">
            {waitlist.length}
          </Badge>
        </div>

        {waitlist.length === 0 ? (
          <Card className="p-4 text-center">
            <p className="text-xs font-semibold text-muted-foreground">
              Nu ai alerte active de coadă. Apasă „Coadă rapidă” pe Acasă sau alege un slot ocupat.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {waitlist.map((item) => (
              <Card
                key={item.id}
                className="flex items-center justify-between gap-3 border-2 border-coral/40 bg-coral-soft/25 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-coral text-[#FDFCFB] shadow-[0_3px_0_var(--coral-lip)]">
                    <BellRing className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-foreground">
                      {item.venueName}
                    </p>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {item.dateLabel} • {item.time} •{' '}
                      <span className="font-extrabold text-coral-soft-foreground">
                        Locul #{item.position}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveWaitlist(item.id)}
                  aria-label="Renunță la coadă"
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                >
                  <Trash2 className="size-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Settings, Light/Dark Switch, Admin Mode & Logout */}
      <Card className="flex flex-col gap-3 border-2 border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-10 items-center justify-center rounded-2xl',
                darkMode
                  ? 'bg-violet-soft text-violet-soft-foreground'
                  : 'bg-amber-soft text-amber-soft-foreground',
              )}
            >
              {darkMode ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </div>
            <div>
              <p className="text-sm font-extrabold text-foreground">
                {darkMode ? 'Dark Mode activ' : 'Light Mode activ'}
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                Comută aspectul aplicației
              </p>
            </div>
          </div>
          <Switch
            checked={darkMode}
            onCheckedChange={onToggleDarkMode}
            ariaLabel="Comută Light și Dark Mode"
          />
        </div>

        <Separator />

        <Button
          variant="blue"
          size="default"
          className="w-full"
          onClick={onOpenAdminPreview}
        >
          <LayoutGrid />
          Previzualizare administrator (Demo)
        </Button>

        <Button variant="outline" size="default" className="w-full" onClick={onLogout} disabled={loggingOut}>
          <LogOut />
          {loggingOut ? 'Se deconectează…' : 'Deconectare'}
        </Button>
      </Card>
    </div>
  );
}
