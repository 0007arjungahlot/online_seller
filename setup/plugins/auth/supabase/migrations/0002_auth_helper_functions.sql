-- ============================================================================
-- 00_auth — helper functions
-- ============================================================================
-- helper_auth_* functions are internal building blocks. Most are NOT meant
-- to be callable directly by a client — they exist so main_auth_* functions
-- (and triggers) don't repeat logic, per the atomicity rule: a main
-- function does its permission check, calls whichever helpers it needs,
-- and returns exactly once at the end.
--
-- Two helpers are the exception: is_platform_admin() and
-- is_tenant_member() are called directly INSIDE row level security
-- policies (0005), not just from other functions — RLS evaluates under
-- the querying user's own privileges, so those two specifically must be
-- grantable to `authenticated`. Every other helper below stays ungrantable
-- on purpose: only a SECURITY DEFINER main function (which runs as the
-- function owner) can reach them, which is what keeps them "helper, not
-- public API".
--
-- Postgres grants EXECUTE to PUBLIC by default on every new function —
-- each function below explicitly revokes that the moment it's created.
-- ============================================================================

create or replace function "00_auth".helper_auth_is_platform_admin()
returns boolean
language sql
security definer
set search_path = "00_auth", public
stable
as $$
  select exists (select 1 from "00_auth".platform_admins where user_id = auth.uid());
$$;
revoke execute on function "00_auth".helper_auth_is_platform_admin() from public;
grant execute on function "00_auth".helper_auth_is_platform_admin() to authenticated;

create or replace function "00_auth".helper_auth_is_tenant_member(target_tenant_id uuid)
returns boolean
language sql
security definer
set search_path = "00_auth", public
stable
as $$
  select exists (
    select 1 from "00_auth".members
    where tenant_id = target_tenant_id and user_id = auth.uid()
  );
$$;
revoke execute on function "00_auth".helper_auth_is_tenant_member(uuid) from public;
grant execute on function "00_auth".helper_auth_is_tenant_member(uuid) to authenticated;

-- Private: called from three places:
--   1. main_auth_invite_member — validates role before writing the invite row
--   2. main_auth_accept_invite — re-validates the invite's role_id at acceptance
--      time (defense-in-depth: the invite row could have been tampered between
--      issue and acceptance if not for the invite-update guard trigger in 0004)
--   3. members_write RLS WITH CHECK — prevents a direct table write from
--      setting a role_id that belongs to a different tenant (see 0005)
create or replace function "00_auth".helper_auth_role_belongs_to_tenant(target_role_id uuid, target_tenant_id uuid)
returns boolean
language sql
security definer
set search_path = "00_auth", public
stable
as $$
  select exists (
    select 1 from "00_auth".roles
    where id = target_role_id and tenant_id = target_tenant_id
  );
$$;
revoke execute on function "00_auth".helper_auth_role_belongs_to_tenant(uuid, uuid) from public;
grant execute on function "00_auth".helper_auth_role_belongs_to_tenant(uuid, uuid) to authenticated;

-- Private: used by main_auth_create_role for a clean error message, and
-- by the anti-privilege-escalation trigger in 0004 as the same rule
-- enforced a second time at the row level (defense in depth — the trigger
-- catches direct table writes that don't go through the main function).
create or replace function "00_auth".helper_auth_permission_allowed_for_tenant(target_permission_id text, target_tenant_id uuid)
returns boolean
language sql
security definer
set search_path = "00_auth", public
stable
as $$
  select exists (
    select 1 from "00_auth".tenant_allowed_permissions
    where tenant_id = target_tenant_id and permission_id = target_permission_id
  );
$$;
revoke execute on function "00_auth".helper_auth_permission_allowed_for_tenant(text, uuid) from public;
-- No grant to authenticated: this one is only ever called from inside
-- other SECURITY DEFINER functions/triggers, never directly by RLS or a
-- client, so it stays fully private.

-- Private: creates a tenant's Owner role. Shared by main_auth_onboard_tenant
-- (self-serve) and main_auth_provision_tenant (developer-initiated) so the
-- "what does Owner mean" definition lives in exactly one place.
create or replace function "00_auth".helper_auth_create_owner_role(target_tenant_id uuid)
returns uuid
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_role_id uuid;
begin
  insert into "00_auth".roles (tenant_id, name, is_owner)
  values (target_tenant_id, 'Owner', true)
  returning id into v_role_id;

  return v_role_id;
end;
$$;
revoke execute on function "00_auth".helper_auth_create_owner_role(uuid) from public;

-- Private: grants a new tenant its default core entitlements. Shared by
-- the same two main functions as above.
create or replace function "00_auth".helper_auth_grant_default_entitlements(target_tenant_id uuid, actor_id uuid)
returns void
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_permission text;
begin
  foreach v_permission in array array['tenant.manage', 'roles.manage', 'team.manage'] loop
    insert into "00_auth".tenant_allowed_permissions (tenant_id, permission_id, granted_by)
    values (target_tenant_id, v_permission, actor_id)
    on conflict do nothing;
  end loop;
end;
$$;
revoke execute on function "00_auth".helper_auth_grant_default_entitlements(uuid, uuid) from public;
