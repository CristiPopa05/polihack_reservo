CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    phone TEXT UNIQUE,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin', 'superadmin')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('sports_facility', 'ngo')),
    cui TEXT,
    iban TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    is_verified INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE organization_members (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('owner', 'manager', 'staff')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (organization_id, user_id)
);

CREATE TABLE venues (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    neighborhood TEXT,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    amenities TEXT,
    cover_image_url TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE pitches (
    id TEXT PRIMARY KEY,
    venue_id TEXT NOT NULL,
    name TEXT NOT NULL,
    format TEXT NOT NULL,
    max_players INTEGER NOT NULL DEFAULT 12,
    surface_type TEXT DEFAULT 'synthetic_grass',
    is_covered INTEGER NOT NULL DEFAULT 0,
    default_price_cents INTEGER NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
);

CREATE TABLE slots (
    id TEXT PRIMARY KEY,
    pitch_id TEXT NOT NULL,
    start_time INTEGER NOT NULL,
    end_time INTEGER NOT NULL,
    price_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'blocked_by_admin')),
    block_reason TEXT,
    FOREIGN KEY (pitch_id) REFERENCES pitches(id) ON DELETE CASCADE,
    UNIQUE (pitch_id, start_time)
);

CREATE TABLE bookings (
    id TEXT PRIMARY KEY,
    slot_id TEXT NOT NULL,
    organizer_id TEXT NOT NULL,
    payment_mode TEXT NOT NULL CHECK (payment_mode IN ('full', 'split')),
    status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'confirmed', 'cancelled', 'expired')),
    total_amount_cents INTEGER NOT NULL,
    open_spots INTEGER NOT NULL DEFAULT 0,
    total_spots INTEGER NOT NULL,
    notes TEXT,
    expires_at INTEGER,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE RESTRICT,
    FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE booking_participants (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    is_organizer INTEGER NOT NULL DEFAULT 0,
    amount_due_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
    joined_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (booking_id, user_id)
);

CREATE TABLE payments (
    id TEXT PRIMARY KEY,
    booking_participant_id TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'stripe',
    provider_payment_id TEXT UNIQUE,
    amount_cents INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'RON',
    status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'succeeded', 'failed', 'refunded')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (booking_participant_id) REFERENCES booking_participants(id) ON DELETE CASCADE
);

CREATE TABLE waitlist_entries (
    id TEXT PRIMARY KEY,
    slot_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'claimed', 'expired', 'cancelled')),
    offer_expires_at INTEGER,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (slot_id, user_id)
);

CREATE TABLE competitions (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    venue_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    format TEXT NOT NULL,
    entry_fee_cents INTEGER NOT NULL DEFAULT 0,
    max_teams INTEGER NOT NULL,
    registration_deadline INTEGER NOT NULL,
    start_date INTEGER NOT NULL,
    end_date INTEGER,
    banner_url TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('draft', 'open', 'full', 'ongoing', 'completed', 'cancelled')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE SET NULL
);

CREATE TABLE competition_registrations (
    id TEXT PRIMARY KEY,
    competition_id TEXT NOT NULL,
    captain_user_id TEXT NOT NULL,
    team_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'waived')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'withdrawn')),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE,
    FOREIGN KEY (captain_user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (competition_id, team_name)
);

CREATE UNIQUE INDEX idx_active_booking_per_slot ON bookings(slot_id) WHERE status IN ('pending_payment', 'confirmed');

CREATE INDEX idx_slots_pitch_time ON slots(pitch_id, start_time);

CREATE INDEX idx_bookings_status_expires ON bookings(status, expires_at);

CREATE INDEX idx_bookings_open_spots ON bookings(status, open_spots) WHERE open_spots > 0;

CREATE INDEX idx_waitlist_slot_status ON waitlist_entries(slot_id, status, created_at);

CREATE INDEX idx_competitions_status_date ON competitions(status, start_date);
