-- ============================================================================
-- 00_auth -- schema and table grants
-- ============================================================================
-- Postgres denies ALL access to any schema object for any role that hasn't
-- been granted USAGE on the schema first. This is independent of RLS and
-- independent of Supabase's "Exposed schemas" dashboard setting (that only
-- controls PostgREST routing, not Postgres privileges).
--
-- Without this migration every .rpc() call and every direct
-- .schema('00_auth').from(...) call will fail with:
--   "permission denied for schema 00_auth"
-- even if RLS policies, EXECUTE grants, and the dashboard setting are
-- all correct.
--
-- Grant strategy:
--   authenticated -- needs USAGE + DML on every table that RLS policies
--     govern. RLS then enforces row-level access on top. We grant exactly
--     the DML verbs that the RLS policies allow; granting more would not
--     bypass RLS, but it would be unnecessarily permissive.
--
--   service_role -- bypasses RLS by design (Supabase default). Needs USAGE
--     + SELECT + INSERT + DELETE on platform_admins (the one table the
--     service-role edge function writes directly). All other tables are
--     reached by service_role only through SECURITY DEFINER functions,
--     which run as the function owner and already have full access.
--
--   anon -- deliberately receives nothing. Anonymous users reach this
--     schema only through SECURITY DEFINER functions (main_auth_onboard_tenant,
--     main_auth_accept_invite) which run as the function owner, not as anon.
-- ============================================================================

grant usage on schema "00_auth" to authenticated;
grant usage on schema "00_auth" to service_role;

-- authenticated table grants -----------------------------------------------

-- tenants: SELECT (RLS tenants_select), UPDATE (RLS tenants_update).
-- INSERT/DELETE intentionally omitted -- tenants are created only through
-- main_auth_onboard_tenant / main_auth_provision_tenant (SECURITY DEFINER).
grant select, update on "00_auth".tenants to authenticated;

-- platform_admins: SELECT only -- no write path for authenticated clients
-- (intentionally no write RLS policy; service_role edge function is the
-- only writer).
grant select on "00_auth".platform_admins to authenticated;

-- permissions: SELECT + INSERT (RLS permissions_write = platform admin only).
-- UPDATE/DELETE omitted -- the catalog uses INSERT + on-conflict; no updates.
grant select, insert on "00_auth".permissions to authenticated;

-- tenant_allowed_permissions: SELECT + INSERT + DELETE
-- (RLS: platform admin for write, members for select).
grant select, insert, delete on "00_auth".tenant_allowed_permissions to authenticated;

-- roles: SELECT + INSERT + UPDATE + DELETE (RLS roles_write = roles.manage).
grant select, insert, update, delete on "00_auth".roles to authenticated;

-- role_permissions: SELECT + INSERT + DELETE (RLS role_permissions_write).
grant select, insert, delete on "00_auth".role_permissions to authenticated;

-- members: SELECT + INSERT + UPDATE + DELETE (RLS members_write = team.manage).
grant select, insert, update, delete on "00_auth".members to authenticated;

-- invites: SELECT + UPDATE only.
-- INSERT goes through main_auth_invite_member (SECURITY DEFINER);
-- the only direct write RLS allows is revoking via UPDATE.
grant select, update on "00_auth".invites to authenticated;

-- audit_log: SELECT only -- no client-initiated writes ever.
grant select on "00_auth".audit_log to authenticated;

-- audit_log identity sequence: authenticated needs USAGE so the SECURITY
-- DEFINER trigger can insert (the sequence privilege check occurs at the
-- session level, not at the function-owner level).
grant usage on sequence "00_auth".audit_log_id_seq to authenticated;

-- service_role table grants ------------------------------------------------

-- platform_admins: INSERT + SELECT + DELETE -- the only table the service-role
-- edge function (edge_auth_developer_manage_platform_admin) writes directly.
-- All other 00_auth tables are accessed by service_role only through
-- SECURITY DEFINER functions which run as the function owner.
grant select, insert, delete on "00_auth".platform_admins to service_role;

-- realtime publication -----------------------------------------------------

-- Enable Supabase Realtime broadcast on members and role_permissions so
-- RealtimeSync in the Orchestrator receives instant WebSocket notifications
-- when a user's role or tenant permissions change.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = '00_auth' and tablename = 'members'
    ) then
      alter publication supabase_realtime add table "00_auth".members;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = '00_auth' and tablename = 'role_permissions'
    ) then
      alter publication supabase_realtime add table "00_auth".role_permissions;
    end if;
  end if;
end;
$$;
