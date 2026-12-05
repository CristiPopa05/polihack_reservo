import { useState } from 'react';
import { Award, Building2, Calendar, Check, HeartHandshake, MapPin, Trophy, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const COMP_FILTERS = [
  { id: 'all', label: 'Toate' },
  { id: 'baze', label: 'Cupe Teren' },
  { id: 'ong', label: 'Turnee ONG' },
];

export function CompetitionsTab({ competitions, onToggleRegister }) {
  const [filter, setFilter] = useState('all');

  const visibleCompetitions = competitions.filter((comp) => {
    if (filter === 'all') return true;
    return comp.category === filter;
  });

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-24">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-violet-soft-foreground">
            Cupe locale, ligi studențești și turnee caritabile
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-foreground">
            Competiții în Cluj
          </h1>
        </div>
        <Badge variant="violet" className="tabular-nums">
          <Trophy className="size-3.5" />
          {visibleCompetitions.length}
        </Badge>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {COMP_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'shrink-0 rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer',
                active
                  ? 'border-violet-lip border-b-4 bg-violet text-[#FDFCFB]'
                  : 'border-border bg-card text-muted-foreground hover:border-violet/50',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Wolt Offers-style Rich Competition Cards */}
      <div className="flex flex-col gap-4">
        {visibleCompetitions.map((comp) => {
          const isOng = comp.category === 'ong';
          const spotsLeft = Math.max(0, comp.maxTeams - comp.registeredTeams);
          const pct = Math.round((comp.registeredTeams / comp.maxTeams) * 100);

          return (
            <Card key={comp.id} className="overflow-hidden border-2 border-border">
              {/* Colorful Wolt-style Offer Header */}
              <div
                className={cn(
                  'relative px-4 pt-3.5 pb-4 text-[#FDFCFB]',
                  isOng
                    ? 'bg-gradient-to-r from-[#9333EA] via-[#A855F7] to-[#EC4899]'
                    : 'bg-gradient-to-r from-[#0D9488] via-[#0E7C9E] to-[#2563EB]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDFCFB] px-2.5 py-1 text-[11px] font-extrabold text-[#18202C] shadow-xs">
                    {isOng ? (
                      <HeartHandshake className="size-3.5 text-[#9333EA]" />
                    ) : (
                      <Building2 className="size-3.5 text-[#0D9488]" />
                    )}
                    {comp.organizerType}
                  </span>

                  <span className="rounded-full bg-[#18202C]/28 px-2.5 py-1 text-[11px] font-extrabold text-[#FDFCFB] backdrop-blur-xs tabular-nums">
                    {spotsLeft <= 2 ? `Ultimele ${spotsLeft} locuri!` : `${spotsLeft} locuri libere`}
                  </span>
                </div>

                <h2 className="mt-2.5 text-base font-extrabold leading-snug tracking-tight text-[#FDFCFB]">
                  {comp.title}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#FDFCFB]/85">
                  Organizator: {comp.organizer}
                </p>
              </div>

              <div className="p-4">
                <div className="flex flex-col gap-1.5 text-xs font-semibold text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 shrink-0 text-sport-blue" />
                    <span>
                      {comp.date} • {comp.format}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">{comp.location}</span>
                  </div>
                </div>

                {/* Fee & Prize colorful strip */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-amber/35 bg-amber-soft/45 p-3">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground">Taxă înscriere</p>
                    <p className="mt-0.5 text-xs font-extrabold text-foreground">{comp.fee}</p>
                  </div>
                  <div className="border-l border-amber/30 pl-2.5">
                    <p className="flex items-center gap-1 text-[11px] font-bold text-amber-soft-foreground">
                      <Award className="size-3" />
                      Premiu / Scop
                    </p>
                    <p className="mt-0.5 text-xs font-extrabold leading-snug text-foreground">
                      {comp.prize}
                    </p>
                  </div>
                </div>

                {/* Teams bar */}
                <div className="mt-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-foreground">
                      <Users className="size-3.5 text-violet" />
                      {comp.registeredTeams}/{comp.maxTeams} echipe înscrise
                    </span>
                    <span className="text-violet-soft-foreground">{pct}%</span>
                  </div>
                  <Progress
                    value={pct}
                    indicatorClassName={isOng ? 'bg-violet' : 'bg-sport-blue'}
                  />
                </div>

                <Button
                  variant={comp.registered ? 'primary' : isOng ? 'violet' : 'accent'}
                  size="default"
                  className="mt-4 w-full"
                  onClick={() => onToggleRegister(comp.id)}
                >
                  {comp.registered ? (
                    <>
                      <Check />
                      Echipa ta este înscrisă
                    </>
                  ) : (
                    <>
                      <Trophy />
                      Înscrie-te
                    </>
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
