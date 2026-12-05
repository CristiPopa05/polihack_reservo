import { useCallback, useEffect, useRef, useState } from 'react';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { VenuesTab } from '@/features/venues/VenuesTab';
import { VenueScheduleSheet } from '@/features/bookings/VenueScheduleSheet';
import { MatchesTab } from '@/features/matches/MatchesTab';
import { CompetitionsTab } from '@/features/competitions/CompetitionsTab';
import { ProfileTab } from '@/features/bookings/ProfileTab';
import { AdminPreviewSheet } from '@/features/admin/AdminPreviewSheet';
import { BottomNav } from '@/components/BottomNav';
import { ToastBanner } from '@/components/ui/toast';
import {
  INITIAL_BOOKINGS,
  INITIAL_COMPETITIONS,
  INITIAL_MATCHES,
  INITIAL_VENUES,
  INITIAL_WAITLIST,
} from '@/data/clujMockData';

const SAMPLE_TEAMMATES = [
  { initials: 'AP', name: 'Alex (Tu)', paid: true },
  { initials: 'DM', name: 'Dan M.', paid: false },
  { initials: 'RM', name: 'Radu M.', paid: false },
  { initials: 'TP', name: 'Tudor P.', paid: false },
  { initials: 'MC', name: 'Mihai C.', paid: false },
  { initials: 'CS', name: 'Cristi S.', paid: false },
  { initials: 'IV', name: 'Ionuț V.', paid: false },
  { initials: 'BG', name: 'Bogdan G.', paid: false },
  { initials: 'AL', name: 'Andrei L.', paid: false },
  { initials: 'NF', name: 'Nicu F.', paid: false },
  { initials: 'SV', name: 'Sergiu V.', paid: false },
  { initials: 'PC', name: 'Paul C.', paid: false },
  { initials: 'GL', name: 'George L.', paid: false },
  { initials: 'DR', name: 'Darius R.', paid: false },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('venues');
  const [darkMode, setDarkMode] = useState(false);

  const [venues, setVenues] = useState(INITIAL_VENUES);
  const [matches, setMatches] = useState(INITIAL_MATCHES);
  const [competitions, setCompetitions] = useState(INITIAL_COMPETITIONS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [waitlist, setWaitlist] = useState(INITIAL_WAITLIST);

  const [sheetState, setSheetState] = useState({
    venueId: null,
    dayId: 'azi',
    slotId: null,
  });
  const [adminPreviewOpen, setAdminPreviewOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const scrollContainerRef = useRef(null);

  const showToast = useCallback((nextToast) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(nextToast);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab, isAuthenticated]);

  const activeVenue = venues.find((v) => v.id === sheetState.venueId) ?? null;

  const waitlistKeys = waitlist.map(
    (item) => `${item.venueId}-${item.dayId ?? 'azi'}-${item.time.split(' ')[0]}`,
  );

  const handleOpenVenue = (venue, dayId = 'azi', slotId = null) => {
    setSheetState({ venueId: venue.id, dayId, slotId });
  };

  const handleCloseVenueSheet = () => {
    setSheetState((prev) => ({ ...prev, venueId: null, slotId: null }));
  };

  const handleQuickWaitlist = () => {
    const venueWithOccupied =
      venues.find((v) => v.slots.some((s) => s.status === 'occupied')) ?? venues[0];
    const occupiedSlot = venueWithOccupied?.slots.find((s) => s.status === 'occupied');
    if (venueWithOccupied) {
      handleOpenVenue(venueWithOccupied, 'azi', occupiedSlot?.id ?? null);
    }
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    setActiveTab('venues');
    showToast({
      type: 'success',
      title: 'Salut, Alex! Bun venit în Reservo',
      description: 'Ai 5 baze sportive disponibile azi în Cluj-Napoca.',
    });
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    handleCloseVenueSheet();
    setAdminPreviewOpen(false);
    setActiveTab('venues');
    showToast({
      type: 'info',
      title: 'Te-ai deconectat',
      description: 'Poți reveni oricând cu un singur tap.',
    });
  };

  const handleConfirmBooking = ({
    venue,
    slot,
    day,
    paymentMode,
    playersCount,
    pricePerPlayer,
    leaveOpenSpots,
    openSpotsCount,
  }) => {
    setVenues((prev) =>
      prev.map((v) => {
        if (v.id !== venue.id) return v;
        const updatedSlots = v.slots.map((s) =>
          s.id === slot.id ? { ...s, status: 'occupied', waitlistCount: 0 } : s,
        );
        const nextFree = updatedSlots.find((s) => s.status === 'free');
        return {
          ...v,
          slots: updatedSlots,
          nextAvailable: nextFree ? nextFree.time : 'Mâine',
        };
      }),
    );

    const participants =
      paymentMode === 'split'
        ? SAMPLE_TEAMMATES.slice(0, playersCount)
        : [SAMPLE_TEAMMATES[0]];

    const newBooking = {
      id: `bk-${Date.now()}`,
      venueName: venue.name,
      area: venue.area,
      dateLabel: day.fullLabel,
      time: `${slot.time} – ${slot.end}`,
      totalPrice: slot.price,
      paymentMode,
      pricePerPlayer,
      playersCount,
      participants,
    };
    setBookings((prev) => [newBooking, ...prev]);

    if (leaveOpenSpots && openSpotsCount > 0) {
      const totalPlayers = Math.max(playersCount, 10);
      const newMatch = {
        id: `m-${Date.now()}`,
        venueId: venue.id,
        venueName: venue.name,
        area: venue.area,
        dayLabel: day.fullLabel,
        dayKey: day.id === 'maine' ? 'maine' : 'azi',
        time: `${slot.time} – ${slot.end}`,
        format: venue.covered ? `${venue.format.split(' ')[0]} • Balon` : venue.format.split(' ')[0],
        level: 'Mediu',
        covered: venue.covered,
        currentPlayers: Math.max(1, totalPlayers - openSpotsCount),
        maxPlayers: totalPlayers,
        pricePerPlayer: Math.ceil(slot.price / totalPlayers),
        hostName: 'Alex P. (Tu)',
        tone: 'peach',
        joined: true,
      };
      setMatches((prev) => [newMatch, ...prev]);
    }

    showToast({
      type: 'success',
      title: 'Rezervare confirmată (Demo)!',
      description: leaveOpenSpots
        ? `${venue.shortName}, ${slot.time} + ${openSpotsCount} locuri deschise în Meciuri.`
        : `${venue.shortName}, ${day.label} la ${slot.time}. O vezi în Profil.`,
    });
  };

  const handleJoinWaitlist = ({ venue, slot, day }) => {
    const newPos = slot.waitlistCount + 1;

    setVenues((prev) =>
      prev.map((v) => {
        if (v.id !== venue.id) return v;
        return {
          ...v,
          slots: v.slots.map((s) =>
            s.id === slot.id ? { ...s, waitlistCount: newPos } : s,
          ),
        };
      }),
    );

    const newItem = {
      id: `wl-${Date.now()}`,
      venueId: venue.id,
      dayId: day.id,
      venueName: venue.name,
      dateLabel: day.fullLabel,
      time: `${slot.time} – ${slot.end}`,
      position: newPos,
      price: slot.price,
    };
    setWaitlist((prev) => [newItem, ...prev]);

    showToast({
      type: 'waitlist',
      title: `Ești pe locul #${newPos} în coadă!`,
      description: `Te notificăm instant dacă se eliberează ${venue.shortName} la ${slot.time}.`,
    });
  };

  const handleRemoveWaitlist = (waitlistId) => {
    setWaitlist((prev) => prev.filter((item) => item.id !== waitlistId));
    showToast({
      type: 'info',
      title: 'Alertă de coadă ștearsă',
      description: 'Nu vei mai primi notificare pentru acel interval.',
    });
  };

  const handleToggleJoinMatch = (matchId) => {
    const target = matches.find((m) => m.id === matchId);
    if (!target) return;

    const joining = !target.joined;
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        return {
          ...m,
          joined: joining,
          currentPlayers: joining
            ? Math.min(m.maxPlayers, m.currentPlayers + 1)
            : Math.max(0, m.currentPlayers - 1),
        };
      }),
    );

    showToast({
      type: joining ? 'success' : 'info',
      title: joining ? 'Loc ocupat la meci!' : 'Ai eliberat locul',
      description: joining
        ? `${target.venueName} • ${target.time} (${target.pricePerPlayer} RON / jucător).`
        : `Locul de la ${target.venueName} este din nou liber.`,
    });
  };

  const handleToggleRegisterCompetition = (compId) => {
    const target = competitions.find((c) => c.id === compId);
    if (!target) return;

    const registering = !target.registered;
    setCompetitions((prev) =>
      prev.map((c) => {
        if (c.id !== compId) return c;
        return {
          ...c,
          registered: registering,
          registeredTeams: registering
            ? Math.min(c.maxTeams, c.registeredTeams + 1)
            : Math.max(0, c.registeredTeams - 1),
        };
      }),
    );

    showToast({
      type: registering ? 'success' : 'info',
      title: registering ? 'Echipă înscrisă (Demo)!' : 'Înscriere anulată',
      description: registering
        ? `${target.organizer} a primit înscrierea echipei tale.`
        : `Ai retras echipa din ${target.title}.`,
    });
  };

  const openMatchesCount = matches.filter((m) => m.currentPlayers < m.maxPlayers).length;

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-outer-shell sm:py-5">
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-background sm:h-[min(860px,94dvh)] sm:max-w-[430px] sm:rounded-[38px] sm:border sm:border-border sm:shadow-[0_24px_60px_rgba(24,32,44,0.16)]">
        <ToastBanner toast={toast} />

        {!isAuthenticated ? (
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
            <LoginScreen
              onLogin={handleLogin}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              onShowToast={showToast}
            />
          </div>
        ) : (
          <>
            <main ref={scrollContainerRef} className="flex-1 overflow-y-auto">
              {activeTab === 'venues' ? (
                <VenuesTab
                  venues={venues}
                  darkMode={darkMode}
                  openMatchesCount={openMatchesCount}
                  waitlistCount={waitlist.length}
                  competitionsCount={competitions.length}
                  onOpenVenue={handleOpenVenue}
                  onQuickWaitlist={handleQuickWaitlist}
                  onNavigateTab={setActiveTab}
                  onShowToast={showToast}
                />
              ) : null}

              {activeTab === 'matches' ? (
                <MatchesTab
                  matches={matches}
                  onToggleJoinMatch={handleToggleJoinMatch}
                />
              ) : null}

              {activeTab === 'competitions' ? (
                <CompetitionsTab
                  competitions={competitions}
                  onToggleRegister={handleToggleRegisterCompetition}
                />
              ) : null}

              {activeTab === 'profile' ? (
                <ProfileTab
                  bookings={bookings}
                  waitlist={waitlist}
                  darkMode={darkMode}
                  onToggleDarkMode={setDarkMode}
                  onRemoveWaitlist={handleRemoveWaitlist}
                  onOpenAdminPreview={() => setAdminPreviewOpen(true)}
                  onLogout={handleLogout}
                  onShowToast={showToast}
                />
              ) : null}
            </main>

            <BottomNav
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              openMatchesCount={openMatchesCount}
              waitlistCount={waitlist.length}
            />

            <VenueScheduleSheet
              venue={activeVenue}
              initialDayId={sheetState.dayId}
              initialSlotId={sheetState.slotId}
              open={Boolean(activeVenue)}
              onClose={handleCloseVenueSheet}
              onConfirmBooking={handleConfirmBooking}
              onJoinWaitlist={handleJoinWaitlist}
              waitlistIds={waitlistKeys}
            />

            <AdminPreviewSheet
              open={adminPreviewOpen}
              onClose={() => setAdminPreviewOpen(false)}
              onShowToast={showToast}
            />
          </>
        )}
      </div>
    </div>
  );
}
