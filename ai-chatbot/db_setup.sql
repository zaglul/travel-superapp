-- db_setup.sql
-- Run once on your PostgreSQL server to bootstrap the database for pgvector.
--
-- Usage:
--   psql -U postgres -f db_setup.sql
--
-- Or step-by-step in psql:
--   \i db_setup.sql

-- 1. Create the application role and database
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'travel_user') THEN
        CREATE ROLE travel_user WITH LOGIN PASSWORD 'travel_secret';
        RAISE NOTICE 'Role travel_user created.';
    ELSE
        RAISE NOTICE 'Role travel_user already exists — skipping.';
    END IF;
END
$$;

CREATE DATABASE travel_superapp
    OWNER       = travel_user
    ENCODING    = 'UTF8'
    LC_COLLATE  = 'en_US.UTF-8'
    LC_CTYPE    = 'en_US.UTF-8'
    TEMPLATE    = template0;

-- 2. Connect to the new database, then install pgvector
\connect travel_superapp

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";   -- for uuid_generate_v4()

-- Grant all privileges to the app user
GRANT ALL PRIVILEGES ON DATABASE travel_superapp TO travel_user;
GRANT ALL PRIVILEGES ON ALL TABLES    IN SCHEMA public TO travel_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO travel_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO travel_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO travel_user;

-- 3. Verify
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
-- Expected output:
--  extname | extversion
-- ---------+------------
--  vector  | 0.7.x
