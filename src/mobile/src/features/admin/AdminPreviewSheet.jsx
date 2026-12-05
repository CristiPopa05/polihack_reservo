import { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Lock, PhoneOff, Plus, Unlock } from 'lucide-react';
import { BottomSheet } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { INITIAL_ADMIN_SCHEDULE } from '@/data/clujMockData';
import { cn } from '@/lib/utils';

export function AdminPreviewSheet({ open, onClose, onShowToast }) {
  const [schedule, setSchedule] = useState(INITIAL_ADMIN_SCHEDULE);

  const toggleSlotBlock = (slotId) => {
    setSchedule((prev) =>
      prev.map((item) => {
        if (item.id !== slotId || item.status === 'booked') return item;
        const nextStatus = item.status === 'free' ? 'blocked' : 'free';
        return {
          ...item,
          status: nextStatus,
          team: nextStatus === 'blocked' ? 'Blocat manual' : null,
        };
      }),
    );
    onShowToast?.({
      type: 'info',
      title: 'Calendar actualizat instant',
      description: 'Jucătorii văd imediat disponibilitatea reală pe hartă și în listă.',
    });
  };

  const bookedCount = schedule.filter((s) => s.status === 'booked').length;
  const totalRevenue = schedule
    .filter((s) => s.status === 'booked')
    .reduce((acc, s) => acc + s.price, 0);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Mod Administrator (Demo)"
      subtitle="Baza Sportivă Gheorgheni • Teren 1 — Azi, 5 Dec"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl border-2 border-sport-blue/30 bg-sport-blue-soft/60 p-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sport-blue text-[#FDFCFB] shadow-[0_3px_0_var(--sport-blue-lip)]">
            <PhoneOff className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-foreground">
              Calendar digital fără agendă telefonică
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
              Rezervările, plățile split și coada se gestionează automat.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border-2 border-sky/35 bg-sky-soft/45 p-3">
            <p className="text-[11px] font-bold text-sky-soft-foreground">Ore rezervate azi</p>
            <p className="mt-1 text-lg font-extrabold text-foreground tabular-nums">
              {bookedCount} / {schedule.length} ore
            </p>
          </div>
          <div className="rounded-2xl border-2 border-amber/35 bg-amber-soft/45 p-3">
            <p className="text-[11px] font-bold text-amber-soft-foreground">Încasat online</p>
            <p className="mt-1 text-lg font-extrabold text-foreground tabular-nums">
              {totalRevenue} RON
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-foreground">Calendar pe ore</span>
            <span className="text-[11px] font-semibold text-muted-foreground">
              Apasă pe un slot liber
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {schedule.map((item) => (
              <div
                key={item.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-2xl border-2 p-3 transition-colors',
                  item.status === 'booked' && 'border-primary/35 bg-primary-soft/40',
                  item.status === 'free' && 'border-sky/35 bg-sky-soft/30',
                  item.status === 'blocked' && 'border-coral/35 bg-coral-soft/30',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-foreground">
                    {item.time}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-foreground">
                      {item.status === 'booked'
                        ? item.team
                        : item.status === 'blocked'
                          ? item.team
                          : 'Interval liber'}
                    </p>
                    <p className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {item.court} • {item.price} RON
                    </p>
                  </div>
                </div>

                {item.status === 'booked' ? (
                  <Badge variant="primary" className="shrink-0">
                    <CheckCircle2 />
                    Plătit
                  </Badge>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSlotBlock(item.id)}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors',
                      item.status === 'free'
                        ? 'border-border bg-card text-foreground hover:border-coral'
                        : 'border-coral/40 bg-coral-soft text-coral-soft-foreground',
                    )}
                  >
                    {item.status === 'free' ? (
                      <>
                        <Lock className="size-3" />
                        Blochează
                      </>
                    ) : (
                      <>
                        <Unlock className="size-3" />
                        Eliberează
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <Button
          variant="violet"
          size="default"
          className="w-full"
          onClick={() =>
            onShowToast?.({
              type: 'success',
              title: 'Publicare turneu (Demo)',
              description: 'Administratorii pot publica turnee direct în feed-ul Competiții.',
            })
          }
        >
          <Plus />
          Publică turneu nou în feed
        </Button>

        <Button variant="outline" size="default" className="w-full" onClick={onClose}>
          <CalendarCheck2 />
          Înapoi la modul Jucător
        </Button>
      </div>
    </BottomSheet>
  );
}
