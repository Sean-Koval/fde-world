-- Team server schema (Postgres). Safe to run on every start.
create table if not exists players (
  id text primary key,               -- company email from IAP, or the name an admin gave a token
  name text,
  created_at timestamptz not null default now()
);
create table if not exists tokens (
  id uuid primary key,
  hash text not null unique,         -- sha256 of the raw upload token; the raw token is shown once
  player_id text not null references players(id),
  label text not null default '',
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references players(id),
  board text not null check (board in ('ranked', 'self_reported')),
  scenario_id text not null,
  tier int,
  company text,
  avg numeric(4,2) not null,
  verdict text not null,
  fin jsonb,
  local jsonb,                       -- the client's own score, for self-reported rounds
  backend text not null default '',
  model text not null default '',
  build text not null default '',
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists rounds_board_time on rounds (board, created_at desc);
create index if not exists rounds_player on rounds (player_id, created_at desc);
create table if not exists live_rounds (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references players(id),
  scenario_id text not null,
  state jsonb not null,              -- the server's round state: log, found, budget, cards
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists seen (     -- a player saw a scenario's answers; later ranked rounds of it count as self-reported
  player_id text not null references players(id),
  scenario_id text not null,
  at timestamptz not null default now(),
  primary key (player_id, scenario_id)
);
create table if not exists saves (    -- each player's cloud save: progress, unlocks, settings, the round in progress
  player_id text primary key references players(id),
  data jsonb not null,
  rev int not null,                  -- a write names the rev it started from; another rev is a conflict
  device text not null default '',
  updated_at timestamptz not null default now()
);
