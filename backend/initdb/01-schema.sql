-- Schema for the local Postgres container (mirrors the Supabase tables).
-- Runs automatically on first start of the postgres service.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id             TEXT PRIMARY KEY,
  user_id        TEXT REFERENCES users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  subdomain      TEXT UNIQUE NOT NULL,
  template       TEXT NOT NULL,
  git_url        TEXT,
  container_id   TEXT,
  container_name TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'pending',
  webhook_token  TEXT UNIQUE NOT NULL,
  cpu_limit      DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  mem_limit_mb   INTEGER NOT NULL DEFAULT 256,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sites_user ON sites(user_id);
