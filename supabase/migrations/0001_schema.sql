-- NOOR · esquema principal
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create type staff_role as enum ('customer','admin','editor','legal','commercial','finance','support');
create type profile_kind as enum ('baby','kid','explorer','preteen','guardian');
create type title_kind as enum ('movie','series','cartoon');
create type title_status as enum ('draft','in_review','legal_review','approved','published','unpublished');
create type legal_status as enum ('pending','in_review','approved','rejected','suspended');
create type sub_status as enum ('trialing','active','past_due','canceled','expired');

create or replace function public.touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create or replace function public.norm(t text) returns text language sql immutable parallel safe set search_path = public, extensions as
$$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t,''))) $$;

-- ───────────── Contas
create table households (id uuid primary key default gen_random_uuid(), name text not null default 'Minha família', timezone text not null default 'America/Sao_Paulo',
  weekly_report boolean not null default false, created_at timestamptz not null default now());
create table household_pins (household_id uuid primary key references households on delete cascade, pin_hash text not null, updated_at timestamptz not null default now());
create table users (id uuid primary key references auth.users on delete cascade, household_id uuid not null references households on delete restrict, email text not null, full_name text,
  role staff_role not null default 'customer', terms_accepted_at timestamptz, is_demo boolean not null default false, created_at timestamptz not null default now());
create index on users (household_id);
create table avatars (id text primary key, name text not null, image_url text not null, position int not null default 0);
create table profiles (id uuid primary key default gen_random_uuid(), household_id uuid not null references households on delete cascade, name text not null check (char_length(name) between 1 and 24),
  avatar_id text not null references avatars, kind profile_kind not null, created_at timestamptz not null default now());
create index on profiles (household_id);
create table devices (id uuid primary key default gen_random_uuid(), household_id uuid not null references households on delete cascade, name text not null, type text not null default 'web' check (type in ('web','mobile','tablet','tv')),
  last_seen_at timestamptz not null default now(), revoked_at timestamptz, created_at timestamptz not null default now());
create index on devices (household_id);

-- ───────────── Parceiros e direitos
create table licensors (id uuid primary key default gen_random_uuid(), name text not null, country text, contact_name text, email text, phone text, notes text, created_at timestamptz not null default now());
create table distributors (id uuid primary key default gen_random_uuid(), name text not null, country text, website text, email text, phone text, notes text, created_at timestamptz not null default now());
create table production_companies (id uuid primary key default gen_random_uuid(), name text not null, country text, website text, email text, phone text, notes text, created_at timestamptz not null default now());

-- ───────────── Catálogo
create table titles (
  id uuid primary key default gen_random_uuid(), slug text unique not null check (slug ~ '^[a-z0-9-]+$'), kind title_kind not null, title text not null, original_title text not null, tagline text, synopsis text not null default '',
  year int check (year between 1890 and 2100), country text, director text, "cast" text[] not null default '{}', characters text[] not null default '{}', tags text[] not null default '{}',
  rating smallint not null default 0 check (rating in (0,6,10,12,14,16,18)), min_age smallint not null default 0 check (min_age between 0 and 18), duration_s int not null default 0,
  audio_languages text[] not null default '{}', subtitle_languages text[] not null default '{}', poster_url text, landscape_url text, backdrop_url text, accent text,
  is_classic boolean not null default false, is_educational boolean not null default false, is_original boolean not null default false, is_demo boolean not null default false,
  production_company_id uuid references production_companies, distributor_id uuid references distributors, video_source_note text,
  status title_status not null default 'draft', publish_at timestamptz, unpublish_at timestamptz, search text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index titles_search_trgm on titles using gin (search extensions.gin_trgm_ops);
create index on titles (status, publish_at);
create or replace function titles_search_sync() returns trigger language plpgsql set search_path = public, extensions as $$ begin
  new.search = norm(concat_ws(' ', new.title, new.original_title, array_to_string(new.characters,' '), array_to_string(new.tags,' '), new.year::text, new.synopsis)); new.updated_at = now(); return new; end $$;
create trigger t_search before insert or update on titles for each row execute function titles_search_sync();

create table genres (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null);
create table title_genres (title_id uuid references titles on delete cascade, genre_id uuid references genres on delete cascade, primary key (title_id, genre_id));
create index on title_genres (genre_id);
create table universes (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, description text not null default '', image_url text, color text not null default '#7954E8', position int not null default 0, is_active boolean not null default true);
create table title_universes (title_id uuid references titles on delete cascade, universe_id uuid references universes on delete cascade, primary key (title_id, universe_id));
create index on title_universes (universe_id);
-- categories = prateleiras da página inicial
create table categories (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, rule text not null default 'manual' check (rule in ('manual','continue','new','most_watched','originals')),
  layout text not null default 'landscape' check (layout in ('landscape','poster')), position int not null default 0, is_active boolean not null default true);
create table title_categories (title_id uuid references titles on delete cascade, category_id uuid references categories on delete cascade, position int not null default 0, primary key (title_id, category_id));
create index on title_categories (category_id, position);
create table collections (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, description text not null default '', is_active boolean not null default true);
create table title_collections (title_id uuid references titles on delete cascade, collection_id uuid references collections on delete cascade, position int not null default 0, primary key (title_id, collection_id));
create table banners (id uuid primary key default gen_random_uuid(), title_id uuid not null references titles on delete cascade, headline text, position int not null default 0, is_active boolean not null default true, starts_at timestamptz, ends_at timestamptz);
create table seasons (id uuid primary key default gen_random_uuid(), title_id uuid not null references titles on delete cascade, number int not null check (number > 0), name text, unique (title_id, number));
create table episodes (id uuid primary key default gen_random_uuid(), season_id uuid not null references seasons on delete cascade, number int not null check (number > 0), title text not null, synopsis text not null default '', duration_s int not null default 0, thumb_url text, unique (season_id, number));
create table video_assets (id uuid primary key default gen_random_uuid(), title_id uuid not null references titles on delete cascade, episode_id uuid references episodes on delete cascade, kind text not null default 'main' check (kind in ('main','trailer')),
  provider text not null check (provider in ('local','mux')), provider_asset_id text not null, status text not null default 'ready' check (status in ('processing','ready','error')), duration_s int not null default 0, max_height int not null default 720,
  intro_start_s int, intro_end_s int, drm boolean not null default false, created_at timestamptz not null default now(), unique nulls not distinct (title_id, episode_id, kind));
create table audio_tracks (id uuid primary key default gen_random_uuid(), video_asset_id uuid not null references video_assets on delete cascade, language text not null, label text not null);
create table subtitles (id uuid primary key default gen_random_uuid(), video_asset_id uuid not null references video_assets on delete cascade, language text not null, label text not null, unique (video_asset_id, language));

create table licensing_contracts (
  id uuid primary key default gen_random_uuid(), code text unique not null, licensor_id uuid not null references licensors, production_company_id uuid references production_companies, distributor_id uuid references distributors,
  commercial_contact text, email text, phone text, country text, document_url text, evidence_note text, starts_on date not null, ends_on date, -- ends_on nulo = sem vencimento (obra própria)
  territories text[] not null default '{BR}', languages text[] not null default '{pt-BR}', svod boolean not null default true, avod boolean not null default false, tvod boolean not null default false, exclusive boolean not null default false,
  allowed_devices text[], max_plays bigint check (max_plays > 0), drm_required boolean not null default false,
  fee_cents bigint not null default 0 check (fee_cents >= 0), minimum_guarantee_cents bigint not null default 0 check (minimum_guarantee_cents >= 0), royalty_pct numeric(5,2) not null default 0 check (royalty_pct between 0 and 100), per_play_cents numeric(10,4) not null default 0 check (per_play_cents >= 0),
  payment_period text not null default 'monthly' check (payment_period in ('monthly','quarterly','semiannual','annual')), legal_status legal_status not null default 'pending', legal_notes text, renewed_from uuid references licensing_contracts,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (ends_on is null or ends_on >= starts_on));
create trigger t_touch before update on licensing_contracts for each row execute function touch();
create index on licensing_contracts (ends_on);
create table content_rights (id uuid primary key default gen_random_uuid(), title_id uuid not null references titles on delete cascade, contract_id uuid not null references licensing_contracts on delete cascade, unique (title_id, contract_id));
create index on content_rights (contract_id);

-- ───────────── Consumo
create table playback_sessions (id uuid primary key default gen_random_uuid(), household_id uuid not null references households on delete cascade, profile_id uuid not null references profiles on delete cascade, device_id uuid references devices on delete set null,
  title_id uuid not null references titles on delete cascade, episode_id uuid references episodes on delete set null, contract_id uuid references licensing_contracts, country text, watched_s int not null default 0, started_at timestamptz not null default now(), last_beat_at timestamptz not null default now(), ended_at timestamptz, end_reason text);
create index on playback_sessions (household_id, last_beat_at) where ended_at is null;
create index on playback_sessions (title_id, started_at);
create index on playback_sessions (contract_id);
create table watch_history (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles on delete cascade, title_id uuid not null references titles on delete cascade, episode_id uuid references episodes on delete cascade,
  position_s numeric not null default 0, duration_s numeric not null default 0, completed boolean not null default false, updated_at timestamptz not null default now(), unique nulls not distinct (profile_id, title_id, episode_id));
create table screen_time (profile_id uuid references profiles on delete cascade, day date not null, seconds int not null default 0, primary key (profile_id, day));
create table favorites (profile_id uuid references profiles on delete cascade, title_id uuid references titles on delete cascade, created_at timestamptz not null default now(), primary key (profile_id, title_id));
create table watchlists (profile_id uuid references profiles on delete cascade, title_id uuid references titles on delete cascade, created_at timestamptz not null default now(), primary key (profile_id, title_id));
create table parental_controls (profile_id uuid primary key references profiles on delete cascade, daily_limit_min int check (daily_limit_min between 5 and 1440), allowed_from time, allowed_to time, max_rating smallint, autoplay boolean not null default true, bedtime_mode boolean not null default false, updated_at timestamptz not null default now());
create table parental_blocks (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles on delete cascade, title_id uuid references titles on delete cascade, genre_id uuid references genres on delete cascade,
  check (num_nonnulls(title_id, genre_id) = 1), unique nulls not distinct (profile_id, title_id, genre_id));

-- ───────────── Assinaturas e finanças
create table plans (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, price_month_cents int not null check (price_month_cents >= 0), price_year_cents int not null check (price_year_cents >= 0), max_streams int not null check (max_streams > 0), max_profiles int not null check (max_profiles > 0),
  max_height int not null default 720, features text[] not null default '{}', trial_days int not null default 7, position int not null default 0, is_active boolean not null default true);
create table coupons (id uuid primary key default gen_random_uuid(), code text unique not null, percent_off int not null check (percent_off between 1 and 100), max_redemptions int, redeemed int not null default 0, valid_until date, is_active boolean not null default true);
create table subscriptions (id uuid primary key default gen_random_uuid(), household_id uuid not null unique references households on delete cascade, plan_id uuid not null references plans, status sub_status not null, interval text not null default 'month' check (interval in ('month','year')),
  current_period_end timestamptz not null, cancel_at_period_end boolean not null default false, coupon_id uuid references coupons, gateway text, gateway_ref text, is_demo boolean not null default false, created_at timestamptz not null default now(), canceled_at timestamptz);
create table invoices (id uuid primary key default gen_random_uuid(), household_id uuid references households on delete set null, subscription_id uuid references subscriptions on delete set null, amount_cents int not null, status text not null default 'open' check (status in ('open','paid','void','uncollectible')), due_at timestamptz not null default now(), created_at timestamptz not null default now());
create table payments (id uuid primary key default gen_random_uuid(), invoice_id uuid not null references invoices on delete cascade, method text not null check (method in ('card','pix','pix_auto')), gateway text not null, gateway_ref text, status text not null check (status in ('pending','succeeded','failed','refunded')), amount_cents int not null, is_demo boolean not null default false, created_at timestamptz not null default now(), unique (gateway, gateway_ref));
create table royalties (id uuid primary key default gen_random_uuid(), contract_id uuid not null references licensing_contracts, title_id uuid references titles on delete set null, period date not null, plays int not null, watched_s bigint not null, attributed_revenue_cents bigint not null, amount_cents bigint not null, unique (contract_id, title_id, period));
create table royalty_reports (id uuid primary key default gen_random_uuid(), contract_id uuid not null references licensing_contracts, period date not null, total_cents bigint not null, status text not null default 'draft' check (status in ('draft','approved','paid')), created_at timestamptz not null default now(), unique (contract_id, period));
create table financial_transactions (id uuid primary key default gen_random_uuid(), direction text not null check (direction in ('in','out')), category text not null, description text not null, amount_cents bigint not null check (amount_cents >= 0), due_on date not null default current_date, paid_on date, is_demo boolean not null default false, created_at timestamptz not null default now());
create table infrastructure_metrics (id uuid primary key default gen_random_uuid(), metric text not null, value numeric not null, unit text not null, measured_at timestamptz not null default now());

-- ───────────── Comercial, produção e operação
create table commercial_leads (id uuid primary key default gen_random_uuid(), company text not null, country text, website text, source text, stage int not null default 1 check (stage between 1 and 12), owner text, titles_count int, content_hours numeric, value_cents bigint, expected_close date, next_action text, next_action_on date, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create trigger t_touch before update on commercial_leads for each row execute function touch();
create table commercial_contacts (id uuid primary key default gen_random_uuid(), lead_id uuid not null references commercial_leads on delete cascade, name text not null, role text, email text, phone text);
create table commercial_opportunities (id uuid primary key default gen_random_uuid(), lead_id uuid not null references commercial_leads on delete cascade, kind text not null default 'note' check (kind in ('note','meeting','proposal','task','document')), description text not null, due_on date, done boolean not null default false, created_at timestamptz not null default now());
create table radar_opportunities (id uuid primary key default gen_random_uuid(), company text not null, country text, website text, public_contact text, content_type text, catalog_summary text, titles_count int, source text not null, identified_on date not null default current_date, verification text not null default 'unverified' check (verification in ('unverified','commercial_check','legal_check','verified','discarded')), potential text not null default 'unknown' check (potential in ('unknown','low','medium','high')), next_action text, lead_id uuid references commercial_leads on delete set null);
create table original_productions (id uuid primary key default gen_random_uuid(), name text not null, logline text, based_on text, rights_note text, stage int not null default 1 check (stage between 1 and 11), budget_cents bigint, due_on date, owner text, title_id uuid references titles on delete set null, updated_at timestamptz not null default now());
create trigger t_touch before update on original_productions for each row execute function touch();
create table production_tasks (id uuid primary key default gen_random_uuid(), production_id uuid not null references original_productions on delete cascade, area text not null default 'Roteiro', description text not null, assignee text, due_on date, done boolean not null default false);
create table notifications (id uuid primary key default gen_random_uuid(), household_id uuid references households on delete cascade, audience text not null default 'staff' check (audience in ('staff','household')), kind text not null, title text not null, body text, dedupe_key text unique, read_at timestamptz, created_at timestamptz not null default now());
create table support_tickets (id uuid primary key default gen_random_uuid(), household_id uuid references households on delete set null, kind text not null default 'help' check (kind in ('help','content_report','takedown','privacy')), title_id uuid references titles on delete set null, contact_email text, message text not null check (char_length(message) between 5 and 4000), status text not null default 'open' check (status in ('open','in_progress','resolved')), created_at timestamptz not null default now());
create table audit_logs (id bigint generated always as identity primary key, actor_id uuid, table_name text not null, row_id text, action text not null, old_data jsonb, new_data jsonb, created_at timestamptz not null default now());
create index on audit_logs (table_name, row_id);
create index on audit_logs (created_at desc);
create table rate_limits (key text not null, bucket bigint not null, hits int not null default 1, primary key (key, bucket));
