import { useState } from 'react';
import { Check, Clock, Flame, MapPin, ShieldCheck, Umbrella, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const MATCH_FILTERS = [
  { id: 'all', label: 'Toate' },
  { id: 'azi', label: 'Azi' },
  { id: 'maine', label: 'Mâine' },
  { id: 'covered', label: 'Balon încălzit' },
];

const CARD_ACCENTS = {
  peach: {
    bar: 'bg-accent',
    border: 'border-accent/35',
    progress: 'bg-accent',
  },
  coral: {
    bar: 'bg-coral',
    border: 'border-coral/40',
    progress: 'bg-coral',
  },
  sky: {
    bar: 'bg-sky',
    border: 'border-sky/45',
    progress: 'bg-sky',
  },
  teal: {
    bar: 'bg-primary',
    border: 'border-primary/40',
    progress: 'bg-primary',
  },
};

export function MatchesTab({ matches, onToggleJoinMatch }) {
  const [filter, setFilter] = useState('all');

  const filteredMatches = matches.filter((match) => {
    if (filter === 'azi') return match.dayKey === 'azi';
    if (filter === 'maine') return match.dayKey === 'maine';
    if (filter === 'covered') return match.covered;
    return true;
  });

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-24">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-peach-soft-foreground">
            Intră rapid în meciuri din Cluj-Napoca
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-foreground">
            Meciuri cu locuri libere
          </h1>
        </div>
        <Badge variant="peach" className="tabular-nums">
          <Flame className="size-3.5" />
          {filteredMatches.length} active
        </Badge>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {MATCH_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'shrink-0 rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer',
                active
                  ? 'border-accent-lip border-b-4 bg-accent text-accent-foreground'
                  : 'border-border bg-card text-muted-foreground hover:border-accent/50',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Open match cards */}
      <div className="flex flex-col gap-3.5">
        {filteredMatches.map((match) => {
          const freeSpots = Math.max(0, match.maxPlayers - match.currentPlayers);
          const progressValue = Math.round((match.currentPlayers / match.maxPlayers) * 100);
          const isFull = freeSpots === 0 && !match.joined;
          const isAlmostFull = freeSpots === 1;
          const style = CARD_ACCENTS[match.tone] ?? CARD_ACCENTS.peach;

          return (
            <Card key={match.id} className={cn('overflow-hidden border-2', style.border)}>
              {/* Colorful top accent bar */}
              <div className={cn('h-1.5 w-full', style.bar)} />

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={isAlmostFull ? 'coral' : freeSpots > 0 ? 'peach' : 'primary'}>
                      {isAlmostFull
                        ? 'Ultimul loc liber!'
                        : freeSpots > 0
                          ? `${freeSpots} locuri libere`
                          : 'Echipă completă'}
                    </Badge>
                    <Badge variant="secondary">{match.format}</Badge>
                    {match.covered ? (
                      <Badge variant="sky">
                        <Umbrella className="size-3" />
                        Balon
                      </Badge>
                    ) : null}
                  </div>

                  <div className="rounded-2xl bg-amber-soft px-2.5 py-1 text-right tabular-nums shrink-0">
                    <p className="text-sm font-extrabold leading-none text-amber-soft-foreground">
                      {match.pricePerPlayer} RON
                    </p>
                    <p className="mt-0.5 text-[10px] font-bold text-amber-soft-foreground/80">
                      / jucător
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <h2 className="text-base font-extrabold tracking-tight text-foreground">
                    {match.venueName}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5 text-sport-blue" />
                      {match.dayLabel}, {match.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 text-primary" />
                      {match.area}
                    </span>
                  </div>
                </div>

                {/* Players progress bar */}
                <div className="mt-3.5 flex flex-col gap-1.5 rounded-2xl border border-border bg-background p-3">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1.5 text-foreground tabular-nums">
                      <Users className="size-3.5 text-primary" />
                      {match.currentPlayers}/{match.maxPlayers} jucători
                    </span>
                    <span className="text-muted-foreground font-bold">
                      {match.level} • Gazdă {match.hostName}
                    </span>
                  </div>
                  <Progress value={progressValue} indicatorClassName={style.progress} />
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                    <ShieldCheck className="size-3.5 text-primary" />
                    Split automat inclus
                  </span>
                  <Button
                    variant={match.joined ? 'primary' : isAlmostFull ? 'coral' : 'accent'}
                    size="default"
                    disabled={isFull}
                    onClick={() => onToggleJoinMatch(match.id)}
                    className="min-w-[152px]"
                  >
                    {match.joined ? (
                      <>
                        <Check />
                        Loc ocupat
                      </>
                    ) : isFull ? (
                      'Complet'
                    ) : (
                      'Ocupă un loc'
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
