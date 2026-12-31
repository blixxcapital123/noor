-- Row Level Security: isolamento entre famílias e acesso por função
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on household_pins, rate_limits from authenticated;
revoke insert, update, delete on audit_logs from authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function my_household(), has_role(text[]), is_staff(), norm(text), profile_max_age(profile_kind), contract_block_reason(licensing_contracts,text,text,text,boolean) to authenticated;
grant usage on all sequences in schema public to authenticated;

-- Família: leitura do que é seu. Escritas sensíveis passam pelo backend (que valida plano, PIN e limites).
create policy own on households for select to authenticated using (id = my_household());
create policy own on users for select to authenticated using (id = auth.uid());
create policy own on profiles for select to authenticated using (household_id = my_household());
create policy own on devices for select to authenticated using (household_id = my_household());
create policy own on subscriptions for select to authenticated using (household_id = my_household());
create policy own on invoices for select to authenticated using (household_id = my_household());
create policy own on payments for select to authenticated using (exists (select 1 from invoices i where i.id = invoice_id and i.household_id = my_household()));
create policy own on playback_sessions for select to authenticated using (household_id = my_household());
create policy own on notifications for select to authenticated using (audience = 'household' and household_id = my_household());
create policy own on support_tickets for select to authenticated using (household_id = my_household());
create policy own_ins on support_tickets for insert to authenticated with check (household_id = my_household());
do $$ declare t text; begin
  foreach t in array array['watch_history','screen_time','parental_controls','parental_blocks'] loop execute format('create policy own on %I for select to authenticated using (profile_id in (select id from profiles where household_id = my_household()))', t); end loop;
  foreach t in array array['favorites','watchlists'] loop execute format('create policy own on %I for all to authenticated using (profile_id in (select id from profiles where household_id = my_household())) with check (profile_id in (select id from profiles where household_id = my_household()))', t); end loop;
  -- Catálogo: assinante lê o que está publicado
  foreach t in array array['avatars','genres','universes','categories','collections','plans','title_genres','title_universes','title_categories','title_collections'] loop execute format('create policy rd on %I for select to authenticated using (true)', t); end loop;
end $$;
create policy rd on titles for select to authenticated using (status = 'published' and (publish_at is null or publish_at <= now()) and (unpublish_at is null or unpublish_at > now()));
create policy rd on banners for select to authenticated using (is_active);
create policy rd on seasons for select to authenticated using (exists (select 1 from titles t where t.id = title_id));
create policy rd on episodes for select to authenticated using (exists (select 1 from seasons s where s.id = season_id));

-- Equipe: leitura ampla no que é operacional; escrita conforme a função
do $$ declare r record; t text; begin
  for r in select * from (values
    ('editor', array['titles','genres','title_genres','universes','title_universes','categories','title_categories','collections','title_collections','banners','seasons','episodes','video_assets','audio_tracks','subtitles','original_productions','production_tasks']),
    ('legal', array['licensors','licensing_contracts','content_rights']),
    ('commercial', array['production_companies','distributors','commercial_leads','commercial_contacts','commercial_opportunities','radar_opportunities']),
    ('finance', array['plans','coupons','financial_transactions','royalties','royalty_reports','infrastructure_metrics']),
    ('support', array['support_tickets'])) v(role, tabs) loop
    foreach t in array r.tabs loop
      execute format('create policy staff_rd on %I for select to authenticated using (is_staff())', t);
      execute format('create policy staff_ins on %I for insert to authenticated with check (has_role(%L))', t, r.role);
      execute format('create policy staff_upd on %I for update to authenticated using (has_role(%L)) with check (has_role(%L))', t, r.role, r.role);
      execute format('create policy staff_del on %I for delete to authenticated using (has_role(%L))', t, r.role);
    end loop; end loop;
  -- comercial também negocia contratos (status jurídico continua travado por guard_legal)
  foreach t in array array['licensors','licensing_contracts','content_rights'] loop
    execute format('create policy com_ins on %I for insert to authenticated with check (has_role(''commercial''))', t);
    execute format('create policy com_upd on %I for update to authenticated using (has_role(''commercial'')) with check (has_role(''commercial''))', t); end loop;
  foreach t in array array['users','households','subscriptions'] loop execute format('create policy staff_rd on %I for select to authenticated using (has_role(''support'',''finance''))', t); end loop;
  foreach t in array array['invoices','payments'] loop execute format('create policy staff_rd on %I for select to authenticated using (has_role(''finance''))', t); end loop;
end $$;
create policy staff_rd on audit_logs for select to authenticated using (has_role('legal'));
create policy staff_rd on notifications for select to authenticated using (audience = 'staff' and is_staff());
create policy staff_upd on notifications for update to authenticated using (audience = 'staff' and is_staff()) with check (audience = 'staff');
-- Equipe NÃO lê perfis infantis nem histórico individual: o Studio usa somente agregados calculados no backend.
