-- =============================================================================
--  Travel SuperApp — Master PostgreSQL DDL
--  Version  : 2.0.0
--  Encoding : UTF-8
--
--  Execution order
--  ───────────────
--  01  Extensions
--  02  Schema
--  03  ENUM types
--  04  Core tables       (users, tours, hotels, flights, destinations)
--  05  Transactional     (bookings, booking_items, payments)
--  06  Content           (reviews, tour_itinerary_days, hotel_rooms)
--  07  AI / Chatbot      (chat_sessions, chat_messages, chatbot_logs,
--                         knowledge_documents)
--  08  Itinerary planner (itineraries, itinerary_items)
--  09  B-tree indexes
--  10  pgvector HNSW indexes
--  11  updated_at trigger + wiring
--  12  Seed / reference data
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 01. Extensions
-- ─────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";   -- uuid_generate_v4()
CREATE EXTENSION IF NOT EXISTS "pgvector";    -- VECTOR column type + HNSW / IVFFlat indexes
CREATE EXTENSION IF NOT EXISTS "citext";      -- case-insensitive text (used for email)
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- trigram similarity for fuzzy search

-- ─────────────────────────────────────────────────────────────────────────────
-- 02. Schema
-- ─────────────────────────────────────────────────────────────────────────────
CREATE SCHEMA IF NOT EXISTS travel;

-- ─────────────────────────────────────────────────────────────────────────────
-- 03. ENUM types
--     Defined once here; reference them across multiple tables.
-- ─────────────────────────────────────────────────────────────────────────────

-- User roles ─────────────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.user_role AS ENUM ('user', 'agent', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Booking lifecycle ───────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.booking_status AS ENUM (
        'pending',
        'confirmed',
        'cancelled',
        'completed',
        'refunded'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payment lifecycle ───────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.payment_status AS ENUM (
        'pending',
        'completed',
        'failed',
        'refunded',
        'partially_refunded'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payment method ──────────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.payment_method AS ENUM (
        'card',
        'bank_transfer',
        'paypal',
        'stripe',
        'cash'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tour difficulty ─────────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.tour_difficulty AS ENUM ('easy', 'moderate', 'challenging');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Chat message role ───────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.chat_role AS ENUM ('user', 'assistant', 'system');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Cabin class ─────────────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.cabin_class AS ENUM ('economy', 'premium_economy', 'business', 'first');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Booking item type ───────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE travel.booking_item_type AS ENUM ('flight', 'hotel', 'tour', 'transfer', 'activity');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- =============================================================================
-- 04. CORE TABLES
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- users
-- Central identity table. CITEXT email column enforces case-insensitive
-- uniqueness at the DB level (no need for a lower() index).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.users (
    -- Identity
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                VARCHAR(255)            NOT NULL CHECK (char_length(trim(name)) >= 2),
    email               CITEXT                  NOT NULL UNIQUE,
    hashed_password     TEXT                    NOT NULL,
    phone               VARCHAR(30),

    -- Access control
    role                travel.user_role        NOT NULL DEFAULT 'user',
    is_active           BOOLEAN                 NOT NULL DEFAULT TRUE,
    is_verified         BOOLEAN                 NOT NULL DEFAULT FALSE,

    -- Profile
    avatar_url          VARCHAR(500),
    bio                 TEXT,
    preferred_currency  CHAR(3)                 NOT NULL DEFAULT 'USD',
    preferred_language  VARCHAR(10)             NOT NULL DEFAULT 'en',

    -- Timestamps
    last_login_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE travel.users IS
    'Core identity table. email is CITEXT for case-insensitive uniqueness.';
COMMENT ON COLUMN travel.users.role IS
    'user = standard customer | agent = travel agent | admin = superuser';


-- ─────────────────────────────────────────────────────────────────────────────
-- destinations
-- Reference table; used by tours, hotels, and AI embeddings.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.destinations (
    id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255)    NOT NULL,
    country         VARCHAR(100)    NOT NULL,
    country_code    CHAR(2),                        -- ISO 3166-1 alpha-2
    city            VARCHAR(100),
    region          VARCHAR(100),
    description     TEXT,
    image_url       VARCHAR(500),
    latitude        NUMERIC(10, 7),
    longitude       NUMERIC(10, 7),
    timezone        VARCHAR(60),                    -- e.g. 'Europe/Paris'
    -- AI embedding (text-embedding-3-small = 1536 dims; adjust per model)
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE travel.destinations IS
    'Reference catalogue of destinations. embedding column used by RAG engine.';


-- ─────────────────────────────────────────────────────────────────────────────
-- tours
-- Tour packages. destinations stored as JSONB array for multi-destination
-- tours and full flexibility (name, code, nights per stop).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.tours (
    -- Identity
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    title               VARCHAR(255)            NOT NULL CHECK (char_length(trim(title)) >= 3),
    slug                VARCHAR(320)            NOT NULL UNIQUE,

    -- Content
    description         TEXT,
    highlights          TEXT,
    includes            TEXT,                   -- what's covered (JSON array as text)
    excludes            TEXT,                   -- what's not covered
    image_url           VARCHAR(500),
    gallery             JSONB                   DEFAULT '[]',

    -- Geography
    -- JSONB array: [{"name":"Paris","country":"France","nights":3}, ...]
    destinations        JSONB                   NOT NULL DEFAULT '[]',
    primary_country     VARCHAR(100),           -- denormalised for fast filtering

    -- Scheduling & capacity
    duration_days       SMALLINT                NOT NULL CHECK (duration_days >= 1),
    max_group_size      SMALLINT                NOT NULL DEFAULT 15 CHECK (max_group_size >= 1),
    available_slots     SMALLINT                NOT NULL DEFAULT 15 CHECK (available_slots >= 0),
    difficulty          travel.tour_difficulty  NOT NULL DEFAULT 'easy',
    start_date          DATE,
    end_date            DATE,

    -- Pricing
    price               NUMERIC(12, 2)          NOT NULL CHECK (price > 0),
    currency            CHAR(3)                 NOT NULL DEFAULT 'USD',
    discount_pct        NUMERIC(5, 2)           DEFAULT 0
                            CHECK (discount_pct >= 0 AND discount_pct <= 100),

    -- Status
    is_active           BOOLEAN                 NOT NULL DEFAULT TRUE,
    is_featured         BOOLEAN                 NOT NULL DEFAULT FALSE,

    -- Ownership (nullable — system tours have no agent)
    created_by          UUID                    REFERENCES travel.users(id) ON DELETE SET NULL,

    -- Timestamps
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    -- Ensure end_date is after start_date when both are supplied
    CONSTRAINT chk_tour_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

COMMENT ON TABLE travel.tours IS
    'Tour packages. destinations is a JSONB array for multi-stop flexibility.';
COMMENT ON COLUMN travel.tours.discount_pct IS
    'Percentage discount applied on top of price. Effective price = price * (1 - discount_pct/100).';


-- ─────────────────────────────────────────────────────────────────────────────
-- tour_itinerary_days
-- Day-by-day breakdown for a tour package.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.tour_itinerary_days (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    tour_id         UUID        NOT NULL REFERENCES travel.tours(id) ON DELETE CASCADE,
    day_number      SMALLINT    NOT NULL CHECK (day_number >= 1),
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    accommodation   VARCHAR(255),
    meals_included  VARCHAR(20),                -- e.g. 'B,L,D' | 'B' | NULL
    activities      JSONB       DEFAULT '[]',   -- structured activity list

    UNIQUE (tour_id, day_number)
);

COMMENT ON TABLE travel.tour_itinerary_days IS
    'Ordered day-by-day schedule for each tour. Unique per (tour, day).';


-- ─────────────────────────────────────────────────────────────────────────────
-- hotels
-- Hotel catalogue. Rating is a NUMERIC(2,1) constrained 1.0 – 5.0.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.hotels (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                VARCHAR(255)    NOT NULL CHECK (char_length(trim(name)) >= 2),
    description         TEXT,
    country             VARCHAR(100)    NOT NULL,
    city                VARCHAR(100)    NOT NULL,
    address             VARCHAR(500),
    postal_code         VARCHAR(20),
    latitude            NUMERIC(10, 7),
    longitude           NUMERIC(10, 7),

    -- Classification
    star_rating         SMALLINT        NOT NULL DEFAULT 3
                            CHECK (star_rating BETWEEN 1 AND 5),
    -- Average guest rating (computed/updated by trigger or app logic)
    rating              NUMERIC(2, 1)   DEFAULT NULL
                            CHECK (rating IS NULL OR rating BETWEEN 1.0 AND 5.0),
    review_count        INTEGER         NOT NULL DEFAULT 0,

    -- Pricing (lowest room price — denormalised for search filtering)
    price_per_night     NUMERIC(12, 2)  NOT NULL CHECK (price_per_night > 0),
    currency            CHAR(3)         NOT NULL DEFAULT 'USD',

    -- Amenities as JSONB array: ["wifi","pool","gym","spa"]
    amenities           JSONB           DEFAULT '[]',
    image_url           VARCHAR(500),
    gallery             JSONB           DEFAULT '[]',
    check_in_time       TIME            DEFAULT '14:00:00',
    check_out_time      TIME            DEFAULT '11:00:00',

    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE travel.hotels IS
    'Hotel catalogue. rating = average of reviews.rating (maintained by app/trigger). '
    'price_per_night = cheapest room — used as search filter baseline.';
COMMENT ON COLUMN travel.hotels.amenities IS
    'JSONB array of amenity strings, e.g. ["wifi","pool","gym"].';


-- ─────────────────────────────────────────────────────────────────────────────
-- hotel_rooms
-- Room-level inventory for each hotel.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.hotel_rooms (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    hotel_id            UUID            NOT NULL REFERENCES travel.hotels(id) ON DELETE CASCADE,
    room_type           VARCHAR(100)    NOT NULL,   -- standard | deluxe | suite | villa
    description         TEXT,
    capacity            SMALLINT        NOT NULL DEFAULT 2 CHECK (capacity BETWEEN 1 AND 20),
    price_per_night     NUMERIC(12, 2)  NOT NULL CHECK (price_per_night > 0),
    currency            CHAR(3)         NOT NULL DEFAULT 'USD',
    total_rooms         SMALLINT        NOT NULL DEFAULT 1 CHECK (total_rooms >= 1),
    available_rooms     SMALLINT        NOT NULL DEFAULT 1 CHECK (available_rooms >= 0),
    bed_type            VARCHAR(50),               -- king | queen | twin | bunk
    is_active           BOOLEAN         NOT NULL DEFAULT TRUE,

    CONSTRAINT chk_available_le_total CHECK (available_rooms <= total_rooms)
);


-- ─────────────────────────────────────────────────────────────────────────────
-- flights
-- Internal flight catalogue (for first-party booking).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.flights (
    id                  UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    flight_number       VARCHAR(20)             NOT NULL,
    airline             VARCHAR(100)            NOT NULL,
    origin_code         CHAR(3)                 NOT NULL,   -- IATA airport code
    origin_city         VARCHAR(100)            NOT NULL,
    destination_code    CHAR(3)                 NOT NULL,
    destination_city    VARCHAR(100)            NOT NULL,
    departure_time      TIMESTAMPTZ             NOT NULL,
    arrival_time        TIMESTAMPTZ             NOT NULL,
    duration_minutes    SMALLINT                NOT NULL CHECK (duration_minutes > 0),
    cabin_class         travel.cabin_class      NOT NULL DEFAULT 'economy',
    total_seats         SMALLINT                NOT NULL CHECK (total_seats > 0),
    available_seats     SMALLINT                NOT NULL CHECK (available_seats >= 0),
    price               NUMERIC(12, 2)          NOT NULL CHECK (price > 0),
    currency            CHAR(3)                 NOT NULL DEFAULT 'USD',
    stops               SMALLINT                NOT NULL DEFAULT 0 CHECK (stops >= 0),
    layover_info        JSONB                   DEFAULT '[]',
    created_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_flight_times     CHECK (arrival_time > departure_time),
    CONSTRAINT chk_seats_available  CHECK (available_seats <= total_seats),
    UNIQUE (flight_number, departure_time, cabin_class)
);

COMMENT ON COLUMN travel.flights.origin_code IS 'IATA 3-letter airport code, e.g. JFK, LHR.';


-- =============================================================================
-- 05. TRANSACTIONAL TABLES
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- bookings
-- One booking per order, may contain multiple items (tour + hotel + flight).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.bookings (
    id              UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- Human-readable, collision-resistant reference
    reference       VARCHAR(20)             NOT NULL UNIQUE
                        DEFAULT 'TRV-' || upper(substring(md5(gen_random_uuid()::text), 1, 8)),
    user_id         UUID                    NOT NULL REFERENCES travel.users(id)  ON DELETE RESTRICT,
    -- Denormalised FK to primary tour (nullable — could be hotel-only booking)
    tour_id         UUID                    REFERENCES travel.tours(id)           ON DELETE SET NULL,
    status          travel.booking_status   NOT NULL DEFAULT 'pending',
    total_price     NUMERIC(12, 2)          NOT NULL CHECK (total_price >= 0),
    currency        CHAR(3)                 NOT NULL DEFAULT 'USD',
    notes           TEXT,
    -- Snapshot of pricing currency rate at booking time (for reporting)
    fx_rate_to_usd  NUMERIC(16, 6)          DEFAULT 1.0,
    created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE travel.bookings IS
    'Master booking record. One booking = one customer order. '
    'booking_items holds the individual lines (tour, hotel, flight, etc.).';
COMMENT ON COLUMN travel.bookings.reference IS
    'Human-readable booking code shown to the customer, e.g. TRV-A3F8C21B.';


-- ─────────────────────────────────────────────────────────────────────────────
-- booking_items
-- Line items within a booking (mirrors a shopping cart).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.booking_items (
    id              UUID                        PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id      UUID                        NOT NULL REFERENCES travel.bookings(id) ON DELETE CASCADE,
    item_type       travel.booking_item_type    NOT NULL,
    -- Polymorphic reference: exactly one of these should be NOT NULL
    tour_id         UUID                        REFERENCES travel.tours(id)       ON DELETE SET NULL,
    hotel_room_id   UUID                        REFERENCES travel.hotel_rooms(id) ON DELETE SET NULL,
    flight_id       UUID                        REFERENCES travel.flights(id)     ON DELETE SET NULL,
    -- Snapshot of the item at time of booking (prices may change)
    item_title      VARCHAR(255)                NOT NULL,
    quantity        SMALLINT                    NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    unit_price      NUMERIC(12, 2)              NOT NULL CHECK (unit_price >= 0),
    subtotal        NUMERIC(12, 2)              NOT NULL CHECK (subtotal >= 0),
    -- Extra metadata: passenger names, check-in date, seat preferences…
    meta            JSONB                       DEFAULT '{}'
);

COMMENT ON TABLE travel.booking_items IS
    'Line items (cart rows) for a booking. Exactly one of tour_id / hotel_room_id / flight_id '
    'should be set per row. Prices are snapshots — they do not change when catalogue changes.';


-- ─────────────────────────────────────────────────────────────────────────────
-- payments
-- One payment per booking (1-to-1). Supports partial refunds.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.payments (
    id                          UUID                    PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id                  UUID                    NOT NULL UNIQUE
                                    REFERENCES travel.bookings(id) ON DELETE RESTRICT,
    amount                      NUMERIC(12, 2)          NOT NULL CHECK (amount > 0),
    currency                    CHAR(3)                 NOT NULL DEFAULT 'USD',
    method                      travel.payment_method   NOT NULL DEFAULT 'card',
    status                      travel.payment_status   NOT NULL DEFAULT 'pending',
    -- Stripe / PSP fields
    stripe_payment_intent_id    VARCHAR(255)            UNIQUE,
    stripe_client_secret        VARCHAR(500),
    stripe_charge_id            VARCHAR(255),
    -- Refund tracking
    refunded_amount             NUMERIC(12, 2)          DEFAULT 0
                                    CHECK (refunded_amount >= 0),
    refund_reason               TEXT,
    failure_reason              TEXT,
    -- Timestamps
    paid_at                     TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_refund_le_amount CHECK (refunded_amount <= amount)
);

COMMENT ON TABLE travel.payments IS
    'One payment record per booking. Uses Stripe PaymentIntents. '
    'refunded_amount allows partial refunds without a separate refunds table.';


-- =============================================================================
-- 06. CONTENT TABLES
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- reviews
-- Users can review tours and hotels. Constrained to 1–5 integer rating.
-- A user may only review a given tour once (UNIQUE constraint).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.reviews (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID        NOT NULL REFERENCES travel.users(id)  ON DELETE CASCADE,
    -- Polymorphic target: exactly one of tour_id / hotel_id must be set
    tour_id     UUID        REFERENCES travel.tours(id)   ON DELETE CASCADE,
    hotel_id    UUID        REFERENCES travel.hotels(id)  ON DELETE CASCADE,
    rating      SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title       VARCHAR(150),
    comment     TEXT,
    is_verified BOOLEAN     NOT NULL DEFAULT FALSE,  -- verified if user actually booked it
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One review per user per tour
    CONSTRAINT uq_review_user_tour  UNIQUE (user_id, tour_id),
    -- One review per user per hotel
    CONSTRAINT uq_review_user_hotel UNIQUE (user_id, hotel_id),
    -- Exactly one target
    CONSTRAINT chk_review_target CHECK (
        (tour_id IS NOT NULL AND hotel_id IS NULL)
        OR
        (hotel_id IS NOT NULL AND tour_id IS NULL)
    )
);

COMMENT ON TABLE travel.reviews IS
    'User-generated reviews for tours or hotels (not both in one row). '
    'is_verified=TRUE when the reviewer has a completed booking for that item.';


-- =============================================================================
-- 07. AI / CHATBOT TABLES
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- chat_sessions
-- Groups related messages. user_id is nullable (guest/anonymous sessions).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.chat_sessions (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- Nullable: guest users have no account
    user_id     UUID        REFERENCES travel.users(id) ON DELETE SET NULL,
    title       VARCHAR(255),
    -- Store summary embedding to enable session-level semantic search
    embedding   VECTOR(1536),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE travel.chat_sessions IS
    'Conversation container. user_id=NULL for unauthenticated guest sessions.';


-- ─────────────────────────────────────────────────────────────────────────────
-- chat_messages
-- Individual turns within a session.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.chat_messages (
    id          UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id  UUID                NOT NULL REFERENCES travel.chat_sessions(id) ON DELETE CASCADE,
    role        travel.chat_role    NOT NULL,
    content     TEXT                NOT NULL,
    -- Per-message embedding for semantic message search / RAG retrieval
    embedding   VECTOR(1536),
    -- Model metadata: which LLM, token counts, latency
    model_id    VARCHAR(100),
    prompt_tokens   INTEGER,
    completion_tokens INTEGER,
    created_at  TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);


-- ─────────────────────────────────────────────────────────────────────────────
-- chatbot_logs
-- Flat audit log for every chatbot interaction — includes both
-- authenticated and anonymous users. Separate from chat_sessions so we
-- can log raw payloads without revealing session structure.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.chatbot_logs (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- user_id is nullable: guest / anonymous usage is logged without a user link
    user_id         UUID        REFERENCES travel.users(id) ON DELETE SET NULL,
    session_id      UUID        REFERENCES travel.chat_sessions(id) ON DELETE SET NULL,
    message         TEXT        NOT NULL,
    response        TEXT        NOT NULL,
    -- Operational metadata
    model_used      VARCHAR(100),
    latency_ms      INTEGER,
    tokens_used     INTEGER,
    -- Was the RAG engine used for this response?
    rag_used        BOOLEAN     NOT NULL DEFAULT FALSE,
    -- Number of context documents retrieved
    rag_doc_count   SMALLINT    DEFAULT 0,
    error_message   TEXT,
    "timestamp"     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE travel.chatbot_logs IS
    'Flat audit log of all chatbot interactions (authenticated and guest). '
    '"timestamp" column defaults to CURRENT_TIMESTAMP per spec.';
COMMENT ON COLUMN travel.chatbot_logs.user_id IS
    'Nullable FK — NULL when the chatbot is used by a guest with no account.';


-- ─────────────────────────────────────────────────────────────────────────────
-- knowledge_documents
-- RAG source documents ingested into the vector store.
-- LangChain also auto-creates langchain_pg_collection / langchain_pg_embedding.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.knowledge_documents (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    source      VARCHAR(500) NOT NULL,
    content     TEXT         NOT NULL,
    embedding   VECTOR(1536),
    metadata    JSONB        DEFAULT '{}',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- =============================================================================
-- 08. ITINERARY PLANNER TABLES
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- itineraries
-- AI-assisted or manually created travel plans, scoped to a user.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.itineraries (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID        NOT NULL REFERENCES travel.users(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    start_date      DATE,
    end_date        DATE,
    -- draft | confirmed | completed | cancelled
    status          VARCHAR(30) NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','confirmed','completed','cancelled')),
    -- Semantic embedding of the full itinerary for similarity / recommendation
    embedding       VECTOR(1536),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_itinerary_dates CHECK (
        end_date IS NULL OR start_date IS NULL OR end_date >= start_date
    )
);


-- ─────────────────────────────────────────────────────────────────────────────
-- itinerary_items
-- Individual line items within a planner itinerary (different from booking_items).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS travel.itinerary_items (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    itinerary_id    UUID        NOT NULL REFERENCES travel.itineraries(id) ON DELETE CASCADE,
    item_type       VARCHAR(50) NOT NULL,     -- flight | hotel | activity | transfer
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    start_datetime  TIMESTAMPTZ,
    end_datetime    TIMESTAMPTZ,
    location        VARCHAR(255),
    provider_ref    VARCHAR(255),             -- external booking reference
    price_amount    NUMERIC(12, 2),
    price_currency  CHAR(3)     DEFAULT 'USD',
    metadata        JSONB       DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =============================================================================
-- 09. B-TREE INDEXES
--     Rule: index every FK, every column used in WHERE/ORDER BY/JOIN.
-- =============================================================================

-- users ─────────────────────────────────────────────────────────────────────
-- email already has a UNIQUE constraint (which creates a B-tree index).
-- Additional indexes for role-based filtering and login lookups:
CREATE INDEX IF NOT EXISTS idx_users_role
    ON travel.users (role);

CREATE INDEX IF NOT EXISTS idx_users_is_active
    ON travel.users (is_active)
    WHERE is_active = TRUE;   -- partial index: only active users

-- tours ─────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_tours_slug
    ON travel.tours (slug);

CREATE INDEX IF NOT EXISTS idx_tours_primary_country
    ON travel.tours (primary_country);

CREATE INDEX IF NOT EXISTS idx_tours_is_active_featured
    ON travel.tours (is_active, is_featured);

CREATE INDEX IF NOT EXISTS idx_tours_price
    ON travel.tours (price);

CREATE INDEX IF NOT EXISTS idx_tours_start_date
    ON travel.tours (start_date);

CREATE INDEX IF NOT EXISTS idx_tours_created_by
    ON travel.tours (created_by);

-- GIN index for JSONB destinations array (e.g. contains-operator @>)
CREATE INDEX IF NOT EXISTS idx_tours_destinations_gin
    ON travel.tours USING gin (destinations);

-- tour_itinerary_days ───────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_tour_itinerary_days_tour_id
    ON travel.tour_itinerary_days (tour_id);

-- hotels ────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_hotels_city
    ON travel.hotels (city);

CREATE INDEX IF NOT EXISTS idx_hotels_country
    ON travel.hotels (country);

CREATE INDEX IF NOT EXISTS idx_hotels_star_rating
    ON travel.hotels (star_rating);

CREATE INDEX IF NOT EXISTS idx_hotels_price_per_night
    ON travel.hotels (price_per_night);

CREATE INDEX IF NOT EXISTS idx_hotels_is_active
    ON travel.hotels (is_active)
    WHERE is_active = TRUE;

-- hotel_rooms ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_hotel_rooms_hotel_id
    ON travel.hotel_rooms (hotel_id);

CREATE INDEX IF NOT EXISTS idx_hotel_rooms_price
    ON travel.hotel_rooms (price_per_night);

-- flights ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_flights_origin_dest
    ON travel.flights (origin_code, destination_code);

CREATE INDEX IF NOT EXISTS idx_flights_departure_time
    ON travel.flights (departure_time);

CREATE INDEX IF NOT EXISTS idx_flights_cabin_class
    ON travel.flights (cabin_class);

CREATE INDEX IF NOT EXISTS idx_flights_price
    ON travel.flights (price);

-- bookings ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_bookings_user_id
    ON travel.bookings (user_id);

CREATE INDEX IF NOT EXISTS idx_bookings_tour_id
    ON travel.bookings (tour_id);

CREATE INDEX IF NOT EXISTS idx_bookings_status
    ON travel.bookings (status);

CREATE INDEX IF NOT EXISTS idx_bookings_reference
    ON travel.bookings (reference);

CREATE INDEX IF NOT EXISTS idx_bookings_created_at
    ON travel.bookings (created_at DESC);

-- booking_items ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_booking_items_booking_id
    ON travel.booking_items (booking_id);

CREATE INDEX IF NOT EXISTS idx_booking_items_item_type
    ON travel.booking_items (item_type);

CREATE INDEX IF NOT EXISTS idx_booking_items_tour_id
    ON travel.booking_items (tour_id)
    WHERE tour_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_booking_items_flight_id
    ON travel.booking_items (flight_id)
    WHERE flight_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_booking_items_hotel_room_id
    ON travel.booking_items (hotel_room_id)
    WHERE hotel_room_id IS NOT NULL;

-- payments ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_payments_booking_id
    ON travel.payments (booking_id);

CREATE INDEX IF NOT EXISTS idx_payments_status
    ON travel.payments (status);

CREATE INDEX IF NOT EXISTS idx_payments_stripe_intent
    ON travel.payments (stripe_payment_intent_id)
    WHERE stripe_payment_intent_id IS NOT NULL;

-- reviews ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_reviews_user_id
    ON travel.reviews (user_id);

CREATE INDEX IF NOT EXISTS idx_reviews_tour_id
    ON travel.reviews (tour_id)
    WHERE tour_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_hotel_id
    ON travel.reviews (hotel_id)
    WHERE hotel_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_rating
    ON travel.reviews (rating);

-- chat_sessions ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id
    ON travel.chat_sessions (user_id)
    WHERE user_id IS NOT NULL;

-- chat_messages ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id
    ON travel.chat_messages (session_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at
    ON travel.chat_messages (created_at DESC);

-- chatbot_logs ──────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_chatbot_logs_user_id
    ON travel.chatbot_logs (user_id)
    WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_chatbot_logs_session_id
    ON travel.chatbot_logs (session_id)
    WHERE session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_chatbot_logs_timestamp
    ON travel.chatbot_logs ("timestamp" DESC);

-- knowledge_documents ───────────────────────────────────────────────────────
-- GIN for JSONB metadata key-value lookups
CREATE INDEX IF NOT EXISTS idx_knowledge_documents_metadata_gin
    ON travel.knowledge_documents USING gin (metadata);

-- itineraries ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_itineraries_user_id
    ON travel.itineraries (user_id);

CREATE INDEX IF NOT EXISTS idx_itineraries_status
    ON travel.itineraries (status);

-- itinerary_items ───────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_itinerary_items_itinerary_id
    ON travel.itinerary_items (itinerary_id);


-- =============================================================================
-- 10. pgvector HNSW INDEXES
--     HNSW outperforms IVFFlat for recall at low-latency, no training step.
--     m=16, ef_construction=64 is a good starting point for < 5M vectors.
--     Increase ef_construction (e.g. 128) for higher recall in production.
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_destinations_embedding
    ON travel.destinations
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_itineraries_embedding
    ON travel.itineraries
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_embedding
    ON travel.chat_sessions
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_chat_messages_embedding
    ON travel.chat_messages
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_embedding
    ON travel.knowledge_documents
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);


-- =============================================================================
-- 11. TRIGGERS — auto-maintain updated_at
-- =============================================================================

CREATE OR REPLACE FUNCTION travel.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Helper macro to attach trigger to any table
DO $outer$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'users', 'tours', 'hotels', 'flights', 'bookings',
        'payments', 'reviews', 'chat_sessions', 'itineraries'
    ]
    LOOP
        EXECUTE format(
            'CREATE OR REPLACE TRIGGER trg_%1$s_updated_at
             BEFORE UPDATE ON travel.%1$s
             FOR EACH ROW EXECUTE FUNCTION travel.set_updated_at();',
            tbl
        );
    END LOOP;
END;
$outer$;


-- =============================================================================
-- 12. SEED / REFERENCE DATA
-- =============================================================================

-- Destinations ───────────────────────────────────────────────────────────────
INSERT INTO travel.destinations (name, country, country_code, city, description)
VALUES
    ('Eiffel Tower',     'France',       'FR', 'Paris',      'Iconic iron lattice tower on the Champ de Mars.'),
    ('Colosseum',        'Italy',        'IT', 'Rome',       'Ancient amphitheatre at the centre of Rome.'),
    ('Sagrada Família',  'Spain',        'ES', 'Barcelona',  'Gaudí''s unfinished Roman Catholic basilica.'),
    ('Acropolis',        'Greece',       'GR', 'Athens',     'Ancient citadel on a rocky outcrop above Athens.'),
    ('Burj Khalifa',     'UAE',          'AE', 'Dubai',      'World''s tallest building at 828 m.'),
    ('Machu Picchu',     'Peru',         'PE', 'Cusco',      '15th-century Inca citadel in the Andes.'),
    ('Great Wall',       'China',        'CN', 'Beijing',    'Series of fortifications across northern China.'),
    ('Taj Mahal',        'India',        'IN', 'Agra',       'Ivory-white marble mausoleum on the bank of the Yamuna.')
ON CONFLICT DO NOTHING;

-- Admin user (password hash = bcrypt of "Admin@1234" — change in production) ─
INSERT INTO travel.users (name, email, hashed_password, role, is_active, is_verified)
VALUES (
    'Super Admin',
    'admin@travelsuperapp.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdHpW6N0.6LVbsC',
    'admin',
    TRUE,
    TRUE
)
ON CONFLICT (email) DO NOTHING;

-- Sample tour ────────────────────────────────────────────────────────────────
INSERT INTO travel.tours (
    title, slug, description, destinations, primary_country,
    duration_days, max_group_size, available_slots, price, currency,
    difficulty, is_active, is_featured
)
VALUES (
    'European Highlights — 10 Days',
    'european-highlights-10-days',
    'A curated 10-day journey through Paris, Rome, and Barcelona.',
    '[
        {"name":"Paris",     "country":"France", "nights":3},
        {"name":"Rome",      "country":"Italy",  "nights":4},
        {"name":"Barcelona", "country":"Spain",  "nights":3}
    ]'::JSONB,
    'France',
    10, 14, 14, 2499.00, 'USD',
    'easy', TRUE, TRUE
)
ON CONFLICT (slug) DO NOTHING;
