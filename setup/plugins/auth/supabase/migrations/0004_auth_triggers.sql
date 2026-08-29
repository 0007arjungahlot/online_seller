-- ============================================================================
-- 00_auth — triggers
-- ============================================================================
-- These enforce the same rules the main functions already check, but at
-- the row level — defense in depth against anyone writing to these tables
-- directly (SQL console, a future function that forgets the check, etc.)
-- instead of going through main_auth_create_role / main_auth_invite_member.
-- Trigger functions don't need EXECUTE grants — the database invokes them
-- automatically on the relevant DML, not via a role calling them by name.
-- ============================================================================

-- ── Anti-privilege-escalation ────────────────────────────────────────────
-- A tenant can never end up with a role holding a permission the Developer
-- hasn't unlocked for that tenant, no matter how the row got inserted.
create or replace function "00_auth".trigger_auth_validate_role_permission()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_tenant_id uuid;
begin
  select tenant_id into v_tenant_id from "00_auth".roles where id = NEW.role_id;

  if not "00_auth".helper_auth_permission_allowed_for_tenant(NEW.permission_id, v_tenant_id) then
    raise exception 'Permission "%" is not enabled for this tenant by the Developer.', NEW.permission_id;
  end if;

  return NEW;
end;
$$;

drop trigger if exists check_tenant_permission_assignment on "00_auth".role_permissions;
create trigger check_tenant_permission_assignment
  before insert or update on "00_auth".role_permissions
  for each row execute function "00_auth".trigger_auth_validate_role_permission();

-- ── Revocation cascade ──────────────────────────────────────────────────
-- If the Developer revokes a permission from a tenant, strip it from
-- every role in that tenant that currently has it. Without this,
-- revocation is cosmetic — existing role grants would silently survive.
create or replace function "00_auth".trigger_auth_cascade_revoke_permission()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
begin
  delete from "00_auth".role_permissions rp
  using "00_auth".roles r
  where rp.role_id = r.id
    and r.tenant_id = OLD.tenant_id
    and rp.permission_id = OLD.permission_id;

  return OLD;
end;
$$;

drop trigger if exists cascade_tenant_permission_revocation on "00_auth".tenant_allowed_permissions;
create trigger cascade_tenant_permission_revocation
  after delete on "00_auth".tenant_allowed_permissions
  for each row execute function "00_auth".trigger_auth_cascade_revoke_permission();

-- ── Owner role auto-sync ────────────────────────────────────────────────
-- The tenant's Owner role always mirrors every permission the tenant is
-- currently entitled to — kept in sync automatically instead of requiring
-- someone to re-check boxes for the Owner every time the Developer
-- unlocks something new.
create or replace function "00_auth".trigger_auth_sync_owner_role_on_grant()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
begin
  insert into "00_auth".role_permissions (role_id, permission_id)
  select r.id, NEW.permission_id
  from "00_auth".roles r
  where r.tenant_id = NEW.tenant_id and r.is_owner
  on conflict (role_id, permission_id) do nothing;

  return NEW;
end;
$$;

drop trigger if exists sync_owner_role_on_permission_grant on "00_auth".tenant_allowed_permissions;
create trigger sync_owner_role_on_permission_grant
  after insert on "00_auth".tenant_allowed_permissions
  for each row execute function "00_auth".trigger_auth_sync_owner_role_on_grant();

create or replace function "00_auth".trigger_auth_sync_new_owner_role()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
begin
  if NEW.is_owner then
    insert into "00_auth".role_permissions (role_id, permission_id)
    select NEW.id, tap.permission_id
    from "00_auth".tenant_allowed_permissions tap
    where tap.tenant_id = NEW.tenant_id
    on conflict (role_id, permission_id) do nothing;
  end if;
  return NEW;
end;
$$;

drop trigger if exists sync_permissions_on_owner_role_created on "00_auth".roles;
create trigger sync_permissions_on_owner_role_created
  after insert on "00_auth".roles
  for each row execute function "00_auth".trigger_auth_sync_new_owner_role();

-- Block silently demoting a tenant's only Owner role — force an explicit
-- "create a new role, reassign members, delete the old role" path so the
-- sync rule above can never desync from reality.
create or replace function "00_auth".trigger_auth_guard_owner_role_demotion()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
begin
  if OLD.is_owner and not NEW.is_owner then
    raise exception 'Cannot demote a tenant''s owner role. Create a new role and reassign members instead.';
  end if;
  return NEW;
end;
$$;

drop trigger if exists guard_owner_role_demotion on "00_auth".roles;
create trigger guard_owner_role_demotion
  before update on "00_auth".roles
  for each row execute function "00_auth".trigger_auth_guard_owner_role_demotion();

-- ── Invite column guard ──────────────────────────────────────────────────
-- Enforces strict data integrity on the invites table at the row level:
--   1. id, tenant_id, and email are strictly immutable once created.
--   2. Terminal states ('accepted', 'revoked') are locked — no updates allowed.
--   3. If role_id is changed (e.g. during re-invite), it MUST belong to the tenant.
--   4. Status transitions are restricted to pending -> accepted or pending -> revoked.
create or replace function "00_auth".trigger_auth_guard_invite_update()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
begin
  -- 1. Immutable identifiers
  if NEW.id        is distinct from OLD.id or
     NEW.tenant_id is distinct from OLD.tenant_id or
     NEW.email     is distinct from OLD.email
  then
    raise exception 'Cannot modify tenant_id, email, or id of an existing invite.';
  end if;

  -- 2. Terminal state guard
  if OLD.status in ('accepted', 'revoked') then
    raise exception 'Cannot update an invite that is already %.', OLD.status;
  end if;

  -- 3. Cross-tenant role check if role_id changed
  if NEW.role_id is distinct from OLD.role_id then
    if not "00_auth".helper_auth_role_belongs_to_tenant(NEW.role_id, NEW.tenant_id) then
      raise exception 'Role does not belong to this tenant.';
    end if;
  end if;

  -- 4. Status transition validation
  if NEW.status is distinct from OLD.status then
    if NEW.status not in ('accepted', 'revoked') then
      raise exception 'Invalid invite status transition from % to %.', OLD.status, NEW.status;
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists guard_invite_immutable_columns on "00_auth".invites;
create trigger guard_invite_immutable_columns
  before update on "00_auth".invites
  for each row execute function "00_auth".trigger_auth_guard_invite_update();

-- ── Audit log ────────────────────────────────────────────────────────────
create or replace function "00_auth".trigger_auth_audit_log()
returns trigger
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_tenant_id uuid;
  v_actor_id  uuid;
  v_row jsonb;
begin
  v_row := to_jsonb(coalesce(NEW, OLD));

  if v_row ? 'tenant_id' then
    v_tenant_id := (v_row->>'tenant_id')::uuid;
  elsif v_row ? 'role_id' then
    select tenant_id into v_tenant_id from "00_auth".roles where id = (v_row->>'role_id')::uuid;
  else
    v_tenant_id := null;
  end if;

  -- auth.uid() returns NULL when the triggering statement runs under the
  -- service role (no JWT user). Fall back to the row's own identity columns
  -- so the audit record is never fully anonymous for service-role writes.
  v_actor_id := auth.uid();
  if v_actor_id is null then
    -- platform_admins writes carry granted_by; members/invites carry user_id
    if v_row ? 'granted_by' then
      v_actor_id := (v_row->>'granted_by')::uuid;
    elsif v_row ? 'user_id' then
      v_actor_id := (v_row->>'user_id')::uuid;
    end if;
  end if;

  insert into "00_auth".audit_log (tenant_id, actor_id, action, table_name, row_data)
  values (v_tenant_id, v_actor_id, TG_OP, TG_TABLE_NAME, v_row);

  return coalesce(NEW, OLD);
end;
$$;

drop trigger if exists audit_tenant_allowed_permissions on "00_auth".tenant_allowed_permissions;
create trigger audit_tenant_allowed_permissions
  after insert or update or delete on "00_auth".tenant_allowed_permissions
  for each row execute function "00_auth".trigger_auth_audit_log();

drop trigger if exists audit_roles on "00_auth".roles;
create trigger audit_roles
  after insert or update or delete on "00_auth".roles
  for each row execute function "00_auth".trigger_auth_audit_log();

drop trigger if exists audit_role_permissions on "00_auth".role_permissions;
create trigger audit_role_permissions
  after insert or update or delete on "00_auth".role_permissions
  for each row execute function "00_auth".trigger_auth_audit_log();

drop trigger if exists audit_members on "00_auth".members;
create trigger audit_members
  after insert or update or delete on "00_auth".members
  for each row execute function "00_auth".trigger_auth_audit_log();

drop trigger if exists audit_platform_admins on "00_auth".platform_admins;
create trigger audit_platform_admins
  after insert or update or delete on "00_auth".platform_admins
  for each row execute function "00_auth".trigger_auth_audit_log();
