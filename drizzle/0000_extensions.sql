-- Extensions the schema needs, before any table is created
CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- trigram index on products.name (search)
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid() on Postgres older than 13
