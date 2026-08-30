-- ============================================================================
-- 00_auth — row level security
-- ============================================================================
-- Function calls inside USING/WITH CHECK are schema-qualified
-- ("00_auth".function_name(...)) throughout — RLS evaluates under the
-- querying session's own search_path, which by default does NOT include
-- "00_auth", so an unqualified call here would fail to resolve.
-- ============================================================================

alter table "00_auth".tenants                    enable row level security;
alter table "00_auth".platform_admins             enable row level security;
alter table "00_auth".permissions                 enable row level security;
alter table "00_auth".tenant_allowed_permissions  enable row level security;
alter table "00_auth".roles                       enable row level security;
alter table "00_auth".role_permissions            enable row level security;
alter table "00_auth".members                     enable row level security;
alter table "00_auth".invites                     enable row level security;
alter table "00_auth".audit_log                   enable row level security;

-- tenants: members see their own tenant, platform admins see all.
drop policy if exists tenants_select on "00_auth".tenants;
create policy tenants_select on "00_auth".tenants for select
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(id));

drop policy if exists tenants_update on "00_auth".tenants;
create policy tenants_update on "00_auth".tenants for update
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('tenant.manage', id))
  with check ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('tenant.manage', id));

-- platform_admins: readable by admins only. NO write policy at all — the
-- only way in or out is edge_auth_developer_manage_platform_admin, which
-- uses the service role and bypasses RLS entirely. This is intentional:
-- elevating root-level trust should never be reachable through a normal
-- RLS-scoped insert, however permission-checked.
drop policy if exists platform_admins_select on "00_auth".platform_admins;
create policy platform_admins_select on "00_auth".platform_admins for select
  using ("00_auth".helper_auth_is_platform_admin());

-- permissions: the catalog is readable by anyone authenticated (not
-- sensitive on its own — what's sensitive is which tenant/role has which).
-- Only platform admins can add new permission types.
drop policy if exists permissions_select on "00_auth".permissions;
create policy permissions_select on "00_auth".permissions for select
  to authenticated using (true);

drop policy if exists permissions_write on "00_auth".permissions;
create policy permissions_write on "00_auth".permissions for all
  using ("00_auth".helper_auth_is_platform_admin())
  with check ("00_auth".helper_auth_is_platform_admin());

-- tenant_allowed_permissions: tenant members can see what's unlocked for
-- them (needed to render the role editor); only platform admins grant/revoke.
drop policy if exists tenant_allowed_permissions_select on "00_auth".tenant_allowed_permissions;
create policy tenant_allowed_permissions_select on "00_auth".tenant_allowed_permissions for select
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(tenant_id));

drop policy if exists tenant_allowed_permissions_write on "00_auth".tenant_allowed_permissions;
create policy tenant_allowed_permissions_write on "00_auth".tenant_allowed_permissions for all
  using ("00_auth".helper_auth_is_platform_admin())
  with check ("00_auth".helper_auth_is_platform_admin());

-- roles: visible to tenant members; manageable by whoever holds
-- roles.manage in that tenant (the Owner role has it by default via the
-- auto-sync trigger).
drop policy if exists roles_select on "00_auth".roles;
create policy roles_select on "00_auth".roles for select
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(tenant_id));

drop policy if exists roles_write on "00_auth".roles;
create policy roles_write on "00_auth".roles for all
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('roles.manage', tenant_id))
  with check ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('roles.manage', tenant_id));

-- role_permissions: visible to tenant members (via the role's tenant);
-- writable by roles.manage holders. The BEFORE trigger from 0004 still
-- enforces the entitlement check underneath this either way.
drop policy if exists role_permissions_select on "00_auth".role_permissions;
create policy role_permissions_select on "00_auth".role_permissions for select
  using (
    "00_auth".helper_auth_is_platform_admin()
    or exists (
      select 1 from "00_auth".roles r
      where r.id = role_id and "00_auth".helper_auth_is_tenant_member(r.tenant_id)
    )
  );

drop policy if exists role_permissions_write on "00_auth".role_permissions;
create policy role_permissions_write on "00_auth".role_permissions for all
  using (
    "00_auth".helper_auth_is_platform_admin()
    or exists (
      select 1 from "00_auth".roles r
      where r.id = role_id and "00_auth".main_auth_authorize('roles.manage', r.tenant_id)
    )
  )
  with check (
    "00_auth".helper_auth_is_platform_admin()
    or exists (
      select 1 from "00_auth".roles r
      where r.id = role_id and "00_auth".main_auth_authorize('roles.manage', r.tenant_id)
    )
  );

-- members: visible to tenant members; manageable by team.manage holders.
-- WITH CHECK also enforces that the role_id actually belongs to this
-- tenant — without this, a team.manage holder could write a members row
-- pointing to a role in a different tenant, leaking that role's permissions.
-- Note: this alone can't finalize an invite acceptance (the accepting
-- user doesn't have team.manage yet) — that's what main_auth_accept_invite
-- is for, which runs as SECURITY DEFINER and bypasses this policy.
drop policy if exists members_write on "00_auth".members;
create policy members_write on "00_auth".members for all
  using (
    "00_auth".helper_auth_is_platform_admin()
    or "00_auth".main_auth_authorize('team.manage', tenant_id)
  )
  with check (
    (
      "00_auth".helper_auth_is_platform_admin()
      or "00_auth".main_auth_authorize('team.manage', tenant_id)
    )
    and "00_auth".helper_auth_role_belongs_to_tenant(role_id, tenant_id)
  );

drop policy if exists members_select on "00_auth".members;
create policy members_select on "00_auth".members for select
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(tenant_id));

-- invites: tenant members can see pending invites for their tenant;
-- issuing/accepting go through the main functions (SECURITY DEFINER,
-- bypasses RLS by design — see notes above). The one direct write allowed
-- here is revoking an invite, which is a single-table, single-invariant
-- action RLS handles fine on its own.
drop policy if exists invites_select on "00_auth".invites;
create policy invites_select on "00_auth".invites for select
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".helper_auth_is_tenant_member(tenant_id));

drop policy if exists invites_revoke on "00_auth".invites;
create policy invites_revoke on "00_auth".invites for update
  using ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('team.manage', tenant_id))
  with check ("00_auth".helper_auth_is_platform_admin() or "00_auth".main_auth_authorize('team.manage', tenant_id));

-- audit_log: read-only from the client. Tenant members see their own
-- tenant's history, platform admins see everything, no one else sees rows
-- with tenant_id = null (platform-level catalog changes).
drop policy if exists audit_log_select on "00_auth".audit_log;
create policy audit_log_select on "00_auth".audit_log for select
  using (
    "00_auth".helper_auth_is_platform_admin()
    or (tenant_id is not null and "00_auth".helper_auth_is_tenant_member(tenant_id))
  );
