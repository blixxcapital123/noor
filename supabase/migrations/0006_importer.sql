-- Importador de Conteúdo: obras abertas trazidas de acervos públicos, sempre com revisão humana antes de publicar
create table import_items (id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('archive','commons','blender','test','manual')), external_id text not null, source_url text not null check (source_url ~ '^https://'),
  title text not null check (length(title) between 1 and 200), original_title text, synopsis text not null default '', author text, year int check (year between 1870 and 2100), duration_s int not null default 0 check (duration_s >= 0), language text,
  cover_url text check (cover_url ~ '^https://'), video_url text check (video_url ~ '^https://'), format text check (format in ('mp4','webm','hls')), height int,
  licence_code text not null default 'unknown' check (licence_code in ('cc0','pd','cc-by','cc-by-sa','cc-by-nd','cc-by-nc','cc-by-nc-sa','cc-by-nc-nd','authorized','restricted','unknown')), licence_url text check (licence_url ~ '^https?://'), licence_text text, licence_evidence text, attribution text,
  kind title_kind not null default 'movie', series_title text, season_number int check (season_number > 0), episode_number int check (episode_number > 0),
  rating int check (rating in (0,6,10,12,14,16,18)), min_age int check (min_age between 0 and 18), content_flags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','review','published','rejected')),
  licence_ok_by uuid references users on delete set null, licence_ok_at timestamptz, rating_ok_by uuid references users on delete set null, rating_ok_at timestamptz,
  link_status text not null default 'unchecked' check (link_status in ('unchecked','ok','broken')), link_note text, link_checked_at timestamptz, link_failures int not null default 0,
  duplicate_note text, duplicate_ok boolean not null default false, is_demo boolean not null default false,
  title_id uuid references titles on delete set null, episode_id uuid references episodes on delete set null, contract_id uuid references licensing_contracts on delete set null,
  created_by uuid references users on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (source, external_id));
create index on import_items (status, updated_at desc); create index on import_items (title_id); create index on import_items (video_url);

alter table video_assets drop constraint video_assets_provider_check;
alter table video_assets add constraint video_assets_provider_check check (provider in ('local','mux','external')), add column format text not null default 'hls' check (format in ('hls','mp4','webm'));

create or replace function guard_import() returns trigger language plpgsql set search_path = public as $$ begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.status <> 'draft' or new.licence_ok_at is not null or new.rating_ok_at is not null then raise exception 'import_starts_as_draft'; end if;
    new.created_by := auth.uid(); return new;
  end if;
  -- Conferências são da pessoa logada, com a função certa
  if new.licence_ok_at is not null and new.licence_ok_at is distinct from old.licence_ok_at then
    if not has_role('legal') then raise exception 'legal_role_required'; end if;
    if new.licence_code in ('unknown','restricted','cc-by-nc','cc-by-nc-sa','cc-by-nc-nd') then raise exception 'import_licence_blocked'; end if;
    if coalesce(trim(new.licence_evidence), '') = '' then raise exception 'import_no_evidence'; end if;
    if new.licence_code like 'cc-by%' and coalesce(trim(new.author), '') = '' then raise exception 'import_no_author'; end if;
    new.licence_ok_by := auth.uid();
  end if;
  if new.rating_ok_at is not null and new.rating_ok_at is distinct from old.rating_ok_at then
    if not has_role('editor') then raise exception 'import_editor_required'; end if;
    if new.rating is null or new.min_age is null then raise exception 'import_no_rating'; end if; new.rating_ok_by := auth.uid();
  end if;
  -- Mudou o que foi conferido? A conferência cai.
  if (new.video_url, new.source_url, new.author, new.licence_code, new.licence_url, new.licence_text, new.licence_evidence, new.attribution) is distinct from (old.video_url, old.source_url, old.author, old.licence_code, old.licence_url, old.licence_text, old.licence_evidence, old.attribution) then
    if old.status = 'published' then raise exception 'import_locked'; end if; new.licence_ok_at := null; new.licence_ok_by := null; end if;
  if (new.rating, new.min_age, new.video_url) is distinct from (old.rating, old.min_age, old.video_url) then
    if old.status = 'published' then raise exception 'import_locked'; end if; new.rating_ok_at := null; new.rating_ok_by := null; end if;
  if new.video_url is distinct from old.video_url then new.link_status := 'unchecked'; new.link_note := null; new.link_checked_at := null; new.link_failures := 0; end if;
  if new.status = 'published' and old.status <> 'published' then
    if old.status <> 'review' then raise exception 'import_not_in_review'; end if;
    if new.licence_ok_at is null then raise exception 'import_licence_pending'; end if; if new.rating_ok_at is null then raise exception 'import_rating_pending'; end if;
    if new.link_status <> 'ok' then raise exception 'import_link_broken'; end if; if new.duplicate_note is not null and not new.duplicate_ok then raise exception 'import_duplicate'; end if;
    if new.title_id is null or new.contract_id is null then raise exception 'import_no_title'; end if;
  end if; return new; end $$;
create trigger t_import before insert or update on import_items for each row execute function guard_import();
create trigger t_audit after insert or update or delete on import_items for each row execute function audit();

alter table import_items enable row level security; revoke all on import_items from public, anon; grant select, insert, update, delete on import_items to authenticated;
create policy staff_rd on import_items for select to authenticated using (is_staff());
create policy staff_ins on import_items for insert to authenticated with check (has_role('editor'));
create policy staff_upd on import_items for update to authenticated using (has_role('editor','legal')) with check (has_role('editor','legal'));
create policy staff_del on import_items for delete to authenticated using (has_role('editor') and status <> 'published');
revoke execute on function guard_import() from public, anon;
