-- Regras de negócio no banco: identidade, licenciamento, controle parental, auditoria
create or replace function my_household() returns uuid language sql stable security definer set search_path = public as $$ select household_id from users where id = auth.uid() $$;
create or replace function has_role(variadic r text[]) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from users where id = auth.uid() and role <> 'customer' and (role = 'admin' or role::text = any(r))) $$;
create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from users where id = auth.uid() and role <> 'customer') $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare h uuid; begin
  insert into households default values returning id into h;
  insert into users (id, household_id, email, full_name, terms_accepted_at) values (new.id, h, new.email, left(new.raw_user_meta_data->>'full_name', 120), case when new.raw_user_meta_data->>'terms' = 'true' then now() end);
  return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Por que este contrato NÃO permite a reprodução? (null = permite)
create or replace function contract_block_reason(c licensing_contracts, p_country text, p_device text, p_modality text, p_drm boolean) returns text language sql stable set search_path = public as $$
  select case
    when c.legal_status <> 'approved' then 'license_not_approved'
    when current_date < c.starts_on then 'license_not_started'
    when c.ends_on is not null and current_date > c.ends_on then 'license_expired'
    when not (p_country = any(c.territories) or '*' = any(c.territories)) then 'territory'
    when not (case p_modality when 'svod' then c.svod when 'avod' then c.avod when 'tvod' then c.tvod else false end) then 'modality'
    when c.allowed_devices is not null and not (p_device = any(c.allowed_devices)) then 'device'
    when c.drm_required and not p_drm then 'drm_required'
    when c.max_plays is not null and (select count(*) from playback_sessions s where s.contract_id = c.id) >= c.max_plays then 'play_limit'
  end $$;
-- Contrato vigente que autoriza a obra neste contexto
create or replace function active_contract(p_title uuid, p_country text, p_device text, p_drm boolean default false, p_modality text default 'svod') returns uuid language sql stable security definer set search_path = public as $$
  select c.id from content_rights r join licensing_contracts c on c.id = r.contract_id where r.title_id = p_title and contract_block_reason(c, p_country, p_device, p_modality, p_drm) is null order by c.ends_on desc nulls first limit 1 $$;
create or replace function title_block_reason(p_title uuid, p_country text, p_device text, p_drm boolean default false, p_modality text default 'svod') returns text language plpgsql stable security definer set search_path = public as $$
declare t titles; r text; begin
  select * into t from titles where id = p_title;
  if t.id is null or t.status <> 'published' or t.publish_at > now() or t.unpublish_at <= now() then return 'unpublished'; end if;
  if active_contract(p_title, p_country, p_device, p_drm, p_modality) is not null then return null; end if;
  select contract_block_reason(c, p_country, p_device, p_modality, p_drm) into r from content_rights x join licensing_contracts c on c.id = x.contract_id where x.title_id = p_title order by (c.legal_status = 'approved') desc, c.ends_on desc nulls first limit 1;
  return coalesce(r, 'no_license'); end $$;

create or replace function profile_max_age(k profile_kind) returns int language sql immutable as $$ select case k when 'baby' then 3 when 'kid' then 6 when 'explorer' then 9 when 'preteen' then 12 else 99 end $$;
create or replace function title_allowed_for_profile(p_title uuid, p_profile uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from titles t, profiles p left join parental_controls pc on pc.profile_id = p.id where t.id = p_title and p.id = p_profile
    and t.min_age <= profile_max_age(p.kind) and t.rating <= least(profile_max_age(p.kind), coalesce(pc.max_rating, 99))
    and not exists (select 1 from parental_blocks b where b.profile_id = p.id and (b.title_id = t.id or b.genre_id in (select genre_id from title_genres where title_id = t.id)))) $$;

-- Publicar exige: aprovação jurídica (contrato aprovado), capa, banner e vídeo pronto
create or replace function guard_publish() returns trigger language plpgsql set search_path = public as $$ begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    if not exists (select 1 from content_rights r join licensing_contracts c on c.id = r.contract_id where r.title_id = new.id and c.legal_status = 'approved' and (c.ends_on is null or c.ends_on >= current_date)) then raise exception 'publish_no_license'; end if;
    if new.poster_url is null or new.backdrop_url is null or new.landscape_url is null then raise exception 'publish_no_art'; end if;
    if not exists (select 1 from video_assets v where v.title_id = new.id and v.kind = 'main' and v.status = 'ready') then raise exception 'publish_no_video'; end if;
  end if; return new; end $$;
create trigger t_publish before insert or update on titles for each row execute function guard_publish();
-- Só jurídico/admin muda o status jurídico
create or replace function guard_legal() returns trigger language plpgsql set search_path = public as $$ begin
  if auth.uid() is not null and not has_role('legal') and ((tg_op = 'INSERT' and new.legal_status in ('approved')) or (tg_op = 'UPDATE' and new.legal_status is distinct from old.legal_status)) then raise exception 'legal_role_required'; end if; return new; end $$;
create trigger t_legal before insert or update on licensing_contracts for each row execute function guard_legal();

create or replace function audit() returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) - 'search' end; n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) - 'search' end; begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(key, value) into o from jsonb_each(o) where n->key is distinct from value and key <> 'updated_at';
    if o is null then return new; end if;
    select jsonb_object_agg(k, n->k) into n from jsonb_object_keys(o) k;
  end if;
  insert into audit_logs (actor_id, table_name, row_id, action, old_data, new_data) values (auth.uid(), tg_table_name, coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id'), tg_op, o, n); return coalesce(new, old); end $$;
do $$ declare t text; begin
  foreach t in array array['titles','licensing_contracts','content_rights','licensors','distributors','production_companies','universes','categories','title_categories','banners','genres','seasons','episodes','video_assets','plans','coupons','commercial_leads','radar_opportunities','original_productions','financial_transactions','royalty_reports','support_tickets','collections'] loop
    execute format('create trigger t_audit after insert or update or delete on %I for each row execute function audit()', t); end loop;
end $$;
create or replace function audit_role() returns trigger language plpgsql security definer set search_path = public as $$ begin
  insert into audit_logs (actor_id, table_name, row_id, action, old_data, new_data) values (auth.uid(), 'users', new.id::text, 'ROLE', jsonb_build_object('role', old.role), jsonb_build_object('role', new.role)); return new; end $$;
create trigger t_role after update of role on users for each row when (old.role is distinct from new.role) execute function audit_role();

-- Alertas de vencimento 90/60/30/15/7 (idempotente; agendar diariamente)
create or replace function generate_license_alerts() returns int language sql security definer set search_path = public as $$
  with w as (select c.id, c.code, c.ends_on, c.ends_on - current_date as days, (select min(m) from unnest(array[7,15,30,60,90]) m where c.ends_on - current_date <= m) as mark from licensing_contracts c where c.legal_status = 'approved' and c.ends_on >= current_date),
  i as (insert into notifications (kind, title, body, dedupe_key) select 'license_expiring', 'Contrato '||code||' vence em '||days||' dia(s)', 'Vencimento em '||to_char(ends_on,'DD/MM/YYYY')||'. Após essa data a reprodução é bloqueada.', 'lic:'||id||':'||ends_on||':'||mark from w where mark is not null on conflict (dedupe_key) do nothing returning 1)
  select count(*)::int from i $$;

-- Royalties do mês: cada contrato com sua própria regra
create or replace function compute_royalties(p_month date) returns int language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_month); rev numeric; tot numeric; n int; begin
  if exists (select 1 from royalty_reports where period = m and status <> 'draft') then raise exception 'royalty_period_closed'; end if;
  select coalesce(sum(p.amount_cents),0) into rev from payments p where p.status='succeeded' and p.created_at >= m and p.created_at < m + interval '1 month';
  select coalesce(sum(watched_s),0) into tot from playback_sessions where started_at >= m and started_at < m + interval '1 month';
  delete from royalties where period = m; delete from royalty_reports where period = m;
  insert into royalties (contract_id, title_id, period, plays, watched_s, attributed_revenue_cents, amount_cents)
    select s.contract_id, s.title_id, m, count(*), sum(s.watched_s), round(case when tot > 0 then rev * sum(s.watched_s) / tot else 0 end),
      round(case when tot > 0 then rev * sum(s.watched_s) / tot else 0 end * c.royalty_pct / 100 + count(*) * c.per_play_cents)
    from playback_sessions s join licensing_contracts c on c.id = s.contract_id where s.started_at >= m and s.started_at < m + interval '1 month' and s.watched_s > 0 group by s.contract_id, s.title_id, c.royalty_pct, c.per_play_cents;
  get diagnostics n = row_count;
  insert into royalty_reports (contract_id, period, total_cents) select contract_id, m, sum(amount_cents) from royalties where period = m group by contract_id; return n; end $$;
