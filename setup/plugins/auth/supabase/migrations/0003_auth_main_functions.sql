-- ============================================================================
-- 00_auth — main functions
-- ============================================================================
-- main_auth_* functions are the entire public API of this plugin. Every
-- one follows the same shape: check authorization first, call whatever
-- helper_auth_* functions it needs, then return exactly once at the end
-- (RETURN QUERY as the last statement). That's what "atomic" means here —
-- each is one Postgres function, so it's one transaction: either the whole
-- thing lands, or none of it does.
--
-- Deliberately kept to nine functions covering nine distinct authorization
-- boundaries (self-check, two catalog reads, self-serve onboarding,
-- developer-initiated provisioning, role creation, invite issue, invite
-- accept). Simple single-row reads/writes that RLS alone already protects
-- safely (e.g. reading your own tenant's roles, updating a member's role)
-- are left as plain table access — wrapping those in a function too would
-- shrink the list further but add nothing, since RLS is already the
-- correct enforcement point for a single-table, single-invariant write.
-- ============================================================================

-- 1) The single gatekeeper every RLS policy, every other main function,
-- and edge functions call to check "is this user allowed to do X".
create or replace function "00_auth".main_auth_authorize(required_permission text, target_tenant_id uuid)
returns boolean
language plpgsql
security definer
set search_path = "00_auth", public
stable
as $$
declare
  v_result boolean;
begin
  if "00_auth".helper_auth_is_platform_admin() then
    v_result := true;
  else
    v_result := exists (
      select 1
      from "00_auth".members m
      join "00_auth".role_permissions rp on rp.role_id = m.role_id
      where m.user_id = auth.uid()
        and m.tenant_id = target_tenant_id
        and rp.permission_id = required_permission
    );
  end if;

  return v_result;
end;
$$;
revoke execute on function "00_auth".main_auth_authorize(text, uuid) from public;
grant execute on function "00_auth".main_auth_authorize(text, uuid) to authenticated;

-- 2) Frontend-facing: "what can I do in this tenant" in one round trip
-- instead of one main_auth_authorize call per permission the UI gates.
create or replace function "00_auth".main_auth_get_my_permissions(target_tenant_id uuid)
returns table(permission_id text)
language plpgsql
security definer
set search_path = "00_auth", public
stable
as $$
begin
  return query
    select rp.permission_id
    from "00_auth".members m
    join "00_auth".role_permissions rp on rp.role_id = m.role_id
    where m.user_id = auth.uid() and m.tenant_id = target_tenant_id
    union
    select p.id from "00_auth".permissions p where "00_auth".helper_auth_is_platform_admin();
end;
$$;
revoke execute on function "00_auth".main_auth_get_my_permissions(uuid) from public;
grant execute on function "00_auth".main_auth_get_my_permissions(uuid) to authenticated;

-- 3) Developer-portal helper: full catalog + which are already unlocked
-- for a tenant — feeds the "[✓] WhatsApp  [ ] Analytics" checklist.
create or replace function "00_auth".main_auth_get_tenant_catalog(target_tenant_id uuid)
returns table(permission_id text, name text, category text, is_allowed boolean)
language plpgsql
security definer
set search_path = "00_auth", public
stable
as $$
begin
  if not "00_auth".helper_auth_is_platform_admin() then
    raise exception 'Only platform admins can view the tenant permission catalog.';
  end if;

  return query
    select
      p.id,
      p.name,
      p.category,
      "00_auth".helper_auth_permission_allowed_for_tenant(p.id, target_tenant_id) as is_allowed
    from "00_auth".permissions p
    order by p.category, p.name;
end;
$$;
revoke execute on function "00_auth".main_auth_get_tenant_catalog(uuid) from public;
grant execute on function "00_auth".main_auth_get_tenant_catalog(uuid) to authenticated;

-- 4) Tenant-portal helper: only the entitled permissions, plus which ones
-- a given role already has — feeds the role editor, which must only ever
-- show what the tenant is allowed to grant.
create or replace function "00_auth".main_auth_get_role_catalog(target_tenant_id uuid, target_role_id uuid)
returns table(permission_id text, name text, category text, is_assigned boolean)
language plpgsql
security definer
set search_path = "00_auth", public
stable
as $$
begin
  if not ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(target_tenant_id)) then
    raise exception 'Not a member of this tenant.';
  end if;

  return query
    select
      p.id,
      p.name,
      p.category,
      exists (
        select 1 from "00_auth".role_permissions rp
        where rp.role_id = target_role_id and rp.permission_id = p.id
      ) as is_assigned
    from "00_auth".permissions p
    join "00_auth".tenant_allowed_permissions tap
      on tap.permission_id = p.id and tap.tenant_id = target_tenant_id
    order by p.category, p.name;
end;
$$;
revoke execute on function "00_auth".main_auth_get_role_catalog(uuid, uuid) from public;
grant execute on function "00_auth".main_auth_get_role_catalog(uuid, uuid) to authenticated;

-- 5) Self-serve: a signed-in user creates their own tenant and becomes its
-- Owner. Runs as SECURITY DEFINER specifically because a brand-new tenant
-- has zero members, so it can't satisfy the normal team.manage RLS check
-- on `members` — this function is what bootstraps past that chicken-and-
-- egg problem, in one transaction, on the anon key (no service role).
create or replace function "00_auth".main_auth_onboard_tenant(tenant_name text, slug text)
returns table(tenant_id uuid, role_id uuid)
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_tenant_id uuid;
  v_role_id   uuid;
begin
  if auth.uid() is null then
    raise exception 'Must be authenticated to create a tenant.';
  end if;

  insert into "00_auth".tenants (name, slug) values (tenant_name, slug)
  returning id into v_tenant_id;

  v_role_id := "00_auth".helper_auth_create_owner_role(v_tenant_id);
  perform "00_auth".helper_auth_grant_default_entitlements(v_tenant_id, auth.uid());

  insert into "00_auth".members (tenant_id, user_id, role_id)
  values (v_tenant_id, auth.uid(), v_role_id);

  return query select v_tenant_id, v_role_id;
end;
$$;
revoke execute on function "00_auth".main_auth_onboard_tenant(text, text) from public;
grant execute on function "00_auth".main_auth_onboard_tenant(text, text) to authenticated;

-- 6) Developer-initiated: platform admin sets up a tenant on a customer's
-- behalf and invites the owner by email — no service role needed, because
-- unlike creating an auth user directly, writing an invite row is a plain
-- table insert. See edge_auth_developer_provision_tenant for the piece
-- that actually emails the invite link.
create or replace function "00_auth".main_auth_provision_tenant(tenant_name text, slug text, owner_email text)
returns table(tenant_id uuid, role_id uuid, invite_id uuid)
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_tenant_id uuid;
  v_role_id   uuid;
  v_invite_id uuid;
begin
  if not "00_auth".helper_auth_is_platform_admin() then
    raise exception 'Only platform admins can provision tenants on a customer''s behalf.';
  end if;

  insert into "00_auth".tenants (name, slug) values (tenant_name, slug)
  returning id into v_tenant_id;

  v_role_id := "00_auth".helper_auth_create_owner_role(v_tenant_id);
  perform "00_auth".helper_auth_grant_default_entitlements(v_tenant_id, auth.uid());

  insert into "00_auth".invites (tenant_id, role_id, email, invited_by)
  values (v_tenant_id, v_role_id, lower(owner_email), auth.uid())
  returning id into v_invite_id;

  return query select v_tenant_id, v_role_id, v_invite_id;
end;
$$;
revoke execute on function "00_auth".main_auth_provision_tenant(text, text, text) from public;
grant execute on function "00_auth".main_auth_provision_tenant(text, text, text) to authenticated;

-- 7) Tenant owner/admin creates a new role and assigns its initial
-- permissions in one atomic call, instead of an insert-role-then-N-inserts
-- sequence the client would otherwise have to get right (and could get
-- half-done if one of the N fails).
create or replace function "00_auth".main_auth_create_role(target_tenant_id uuid, role_name text, permission_ids text[])
returns table(role_id uuid)
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_role_id uuid;
  v_permission text;
begin
  if not "00_auth".main_auth_authorize('roles.manage', target_tenant_id) then
    raise exception 'Not authorized to create roles for this tenant.';
  end if;

  if role_name is null or trim(role_name) = '' then
    raise exception 'Role name cannot be empty.';
  end if;

  insert into "00_auth".roles (tenant_id, name)
  values (target_tenant_id, trim(role_name))
  returning id into v_role_id;

  if permission_ids is not null then
    foreach v_permission in array permission_ids loop
      if not "00_auth".helper_auth_permission_allowed_for_tenant(v_permission, target_tenant_id) then
        raise exception 'Permission "%" is not enabled for this tenant by the Developer.', v_permission;
      end if;

      insert into "00_auth".role_permissions (role_id, permission_id, assigned_by)
      values (v_role_id, v_permission, auth.uid());
    end loop;
  end if;

  return query select v_role_id;
end;
$$;
revoke execute on function "00_auth".main_auth_create_role(uuid, text, text[]) from public;
grant execute on function "00_auth".main_auth_create_role(uuid, text, text[]) to authenticated;

-- 8) Tenant owner/admin invites a staff member. Writes a pending invite
-- row only — never touches auth.users, which is exactly what keeps this
-- on the anon key instead of needing the service role.
create or replace function "00_auth".main_auth_invite_member(target_tenant_id uuid, target_email text, target_role_id uuid)
returns table(invite_id uuid)
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_invite_id uuid;
  v_clean_email text;
begin
  if not "00_auth".main_auth_authorize('team.manage', target_tenant_id) then
    raise exception 'Not authorized to invite members to this tenant.';
  end if;

  if target_email is null or trim(target_email) = '' then
    raise exception 'Target email cannot be empty.';
  end if;

  v_clean_email := lower(trim(target_email));

  if not "00_auth".helper_auth_role_belongs_to_tenant(target_role_id, target_tenant_id) then
    raise exception 'Role does not belong to this tenant.';
  end if;

  insert into "00_auth".invites (tenant_id, role_id, email, invited_by, expires_at)
  values (target_tenant_id, target_role_id, v_clean_email, auth.uid(), now() + interval '7 days')
  on conflict (tenant_id, email) where status = 'pending'
    do update set
      role_id = excluded.role_id,
      invited_by = excluded.invited_by,
      created_at = now(),
      expires_at = now() + interval '7 days'
  returning id into v_invite_id;

  return query select v_invite_id;
end;
$$;
revoke execute on function "00_auth".main_auth_invite_member(uuid, text, uuid) from public;
grant execute on function "00_auth".main_auth_invite_member(uuid, text, uuid) to authenticated;

-- 9) The invited person calls this themselves after signing up and
-- logging in — self-service, anon key, matches the invite to their own
-- account by email so no one can accept an invite meant for someone else.
create or replace function "00_auth".main_auth_accept_invite(target_invite_id uuid)
returns table(tenant_id uuid, role_id uuid)
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_invite "00_auth".invites%rowtype;
  v_caller_email text;
begin
  if auth.uid() is null then
    raise exception 'Must be authenticated to accept an invite.';
  end if;

  select * into v_invite from "00_auth".invites where id = target_invite_id and status = 'pending';
  if not found then
    raise exception 'Invite not found or already used.';
  end if;

  if v_invite.expires_at < now() then
    raise exception 'Invite has expired. Please request a new invite.';
  end if;

  select email into v_caller_email from auth.users where id = auth.uid();
  if lower(trim(v_caller_email)) is distinct from lower(trim(v_invite.email)) then
    raise exception 'This invite was not issued to your account email.';
  end if;

  -- Verify the invite's role actually belongs to the invite's tenant.
  -- Defense-in-depth: the invite row's role_id could have been tampered
  -- between issue and acceptance (see trigger_auth_guard_invite_update in
  -- 0004, which blocks that path, but we validate here as a second layer).
  if not "00_auth".helper_auth_role_belongs_to_tenant(v_invite.role_id, v_invite.tenant_id) then
    raise exception 'Invite references a role that does not belong to this tenant.';
  end if;

  -- Guard: if the user is already a member of this tenant, do not silently
  -- overwrite their existing role. Changing a member's role must go through
  -- a direct UPDATE on members, which requires team.manage via the RLS
  -- write policy — it cannot be self-served through accept_invite.
  if exists (
    select 1 from "00_auth".members
    where tenant_id = v_invite.tenant_id and user_id = auth.uid()
  ) then
    raise exception 'You are already a member of this tenant. Ask your team admin to change your role if needed.';
  end if;

  insert into "00_auth".members (tenant_id, user_id, role_id)
  values (v_invite.tenant_id, auth.uid(), v_invite.role_id);

  update "00_auth".invites set status = 'accepted', accepted_at = now() where id = target_invite_id;

  return query select v_invite.tenant_id, v_invite.role_id;
end;
$$;
revoke execute on function "00_auth".main_auth_accept_invite(uuid) from public;
grant execute on function "00_auth".main_auth_accept_invite(uuid) to authenticated;
