-- Login próprio (AUTH_PROVIDER=local) sem dar à aplicação acesso direto a auth.users
create schema if not exists app_private;
create or replace function app_private.local_sign_up(p_email text, p_hash text, p_meta jsonb) returns uuid language plpgsql security definer set search_path = public as $$
declare i uuid := gen_random_uuid(); begin insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values (i, p_email, p_hash, p_meta); return i; exception when unique_violation then return null; end $$;
create or replace function app_private.local_credentials(p_email text, out id uuid, out encrypted_password text) returns setof record language sql stable security definer set search_path = public as
$$ select u.id, u.encrypted_password::text from auth.users u where u.email = p_email and u.encrypted_password like 's1$%' $$;
create or replace function app_private.delete_user(p_id uuid) returns void language sql security definer set search_path = public as $$ delete from auth.users where id = p_id $$;
revoke all on schema app_private from public;
revoke execute on all functions in schema app_private from public;
