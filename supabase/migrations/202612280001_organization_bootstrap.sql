-- Secure first-organization bootstrap for the authenticated user.
-- Run only after the initial Neotech schema migration.
create or replace function public.create_organization_for_current_user(p_name text)
returns table (organization_id uuid, organization_name text, member_role text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_organization_id uuid;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Organization name must contain 2 to 120 characters' using errcode = '22023';
  end if;

  insert into public.organizations (name)
  values (v_name)
  returning id into v_organization_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_organization_id, v_user_id, 'owner');

  return query
  select v_organization_id, v_name, 'owner'::text;
end;
$$;

revoke all on function public.create_organization_for_current_user(text) from public;
revoke all on function public.create_organization_for_current_user(text) from anon;
grant execute on function public.create_organization_for_current_user(text) to authenticated;
