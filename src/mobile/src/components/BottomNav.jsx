import { MapPin, Trophy, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  {
    id: 'venues',
    label: 'Terenuri',
    icon: MapPin,
    activePill: 'bg-primary-soft text-primary border-primary/40',
    activeLabel: 'text-primary',
    idleIcon: 'text-primary/70',
  },
  {
    id: 'matches',
    label: 'Meciuri',
    icon: Users,
    activePill: 'bg-peach-soft text-accent border-accent/40',
    activeLabel: 'text-accent',
    idleIcon: 'text-accent/70',
  },
  {
    id: 'competitions',
    label: 'Competiții',
    icon: Trophy,
    activePill: 'bg-violet-soft text-violet border-violet/40',
    activeLabel: 'text-violet',
    idleIcon: 'text-violet/70',
  },
  {
    id: 'profile',
    label: 'Profil',
    icon: User,
    activePill: 'bg-sport-blue-soft text-sport-blue border-sport-blue/40',
    activeLabel: 'text-sport-blue',
    idleIcon: 'text-sport-blue/70',
  },
];

export function BottomNav({ activeTab, onChangeTab, openMatchesCount, waitlistCount }) {
  return (
    <nav
      aria-label="Navigație principală"
      className="absolute right-0 bottom-0 left-0 border-t-2 border-border bg-card/95 px-2 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-md"
      style={{ zIndex: 30 }}
    >
      <div className="grid grid-cols-4 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badgeCount =
            item.id === 'matches'
              ? openMatchesCount
              : item.id === 'profile'
                ? waitlistCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1 transition-transform cursor-pointer active:scale-95"
            >
              <div
                className={cn(
                  'relative flex h-9 w-13 items-center justify-center rounded-2xl border-2 transition-all',
                  active
                    ? cn(item.activePill, 'border-b-[3px] -translate-y-0.5')
                    : 'border-transparent bg-transparent',
                )}
              >
                <Icon
                  className={cn('size-5', active ? '' : item.idleIcon)}
                  strokeWidth={active ? 2.6 : 2.1}
                />
                {badgeCount > 0 && !active ? (
                  <span className="absolute -top-0.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-coral text-[9px] font-extrabold text-[#FDFCFB] ring-2 ring-card tabular-nums">
                    {badgeCount}
                  </span>
                ) : null}
              </div>
              <span
                className={cn(
                  'text-[11px] leading-none',
                  active ? cn('font-extrabold', item.activeLabel) : 'font-bold text-muted-foreground',
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
