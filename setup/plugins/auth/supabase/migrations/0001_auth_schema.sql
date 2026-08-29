-- ============================================================================
-- 00_auth — schema + tables
-- ============================================================================
-- Everything for this plugin lives in its own schema so it never collides
-- with app tables and is easy to find/drop as one unit. The "00_" prefix
-- is just so it sorts to the top of the schema list in the Supabase
-- dashboard / any SQL client — purely cosmetic, has no functional effect.
--
-- IMPORTANT ONE-TIME SETUP: by default Supabase's API layer (PostgREST)
-- only exposes the `public` schema. To call the main_auth_* functions from
-- supabase-js (`.rpc(...)`), add "00_auth" to:
--   Dashboard → Project Settings → API → Exposed schemas
-- Without this step every .rpc() call to a main_auth_* function will 404.
-- ============================================================================

create schema if not exists "00_auth";
create extension if not exists pgcrypto;

-- Skip this table if a `tenants` table already exists elsewhere in your
-- project (e.g. a separate Auth & Tenant plugin) — everything below just
-- needs a uuid primary key to reference.
create table if not exists "00_auth".tenants (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

-- Tier 1: platform super admins — root access to everything, everywhere.
-- No RLS write policy exists for this table on purpose (see 0005) — the
-- only way in or out is edge_auth_developer_manage_platform_admin.
create table if not exists "00_auth".platform_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Master catalog of every permission the platform knows about.
create table if not exists "00_auth".permissions (
  id         text primary key,   -- e.g. 'orders.read', 'whatsapp.manage'
  name       text not null,
  category   text not null,      -- e.g. 'Orders', 'WhatsApp', 'Payments'
  created_at timestamptz not null default now()
);

-- What the Developer has unlocked for a given tenant.
create table if not exists "00_auth".tenant_allowed_permissions (
  tenant_id     uuid not null references "00_auth".tenants(id) on delete cascade,
  permission_id text not null references "00_auth".permissions(id) on delete cascade,
  granted_by    uuid references auth.users(id) on delete set null,
  granted_at    timestamptz not null default now(),
  primary key (tenant_id, permission_id)
);

-- Custom roles a tenant creates for its own staff.
create table if not exists "00_auth".roles (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references "00_auth".tenants(id) on delete cascade,
  name       text not null,
  is_owner   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tenant_id, name)
);

-- At most one owner role per tenant — the owner role is special-cased
-- (see 0004) to always mirror the tenant's full entitlements.
create unique index if not exists roles_one_owner_per_tenant
  on "00_auth".roles (tenant_id)
  where is_owner;

-- Permissions assigned to a role.
create table if not exists "00_auth".role_permissions (
  role_id       uuid not null references "00_auth".roles(id) on delete cascade,
  permission_id text not null references "00_auth".permissions(id) on delete cascade,
  assigned_by   uuid references auth.users(id) on delete set null,
  assigned_at   timestamptz not null default now(),
  primary key (role_id, permission_id)
);

-- Staff belonging to a tenant. ON DELETE RESTRICT on role_id means a role
-- can't be deleted while anyone still holds it.
create table if not exists "00_auth".members (
  tenant_id  uuid not null references "00_auth".tenants(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role_id    uuid not null references "00_auth".roles(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

-- Pending invitations. This is what lets the whole invite flow run on the
-- anon key: inviting someone just writes a row here (no auth.users
-- creation needed); the invited person signs up on their own whenever
-- they want, then calls main_auth_accept_invite to finalize membership.
create table if not exists "00_auth".invites (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references "00_auth".tenants(id) on delete cascade,
  role_id     uuid not null references "00_auth".roles(id) on delete cascade,
  email       text not null,
  invited_by  uuid references auth.users(id) on delete set null,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz
);

-- Only one pending invite per (tenant, email) at a time — re-inviting
-- updates the existing pending row instead of creating a duplicate.
create unique index if not exists invites_one_pending_per_tenant_email
  on "00_auth".invites (tenant_id, email)
  where status = 'pending';

-- Every insert/update/delete on the mutable tables above gets a row here.
create table if not exists "00_auth".audit_log (
  id         bigint generated always as identity primary key,
  tenant_id  uuid,               -- null for platform-level rows (permissions table etc.)
  actor_id   uuid,
  action     text not null,      -- 'INSERT' | 'UPDATE' | 'DELETE'
  table_name text not null,
  row_data   jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_role_permissions_permission
  on "00_auth".role_permissions(permission_id);
create index if not exists idx_members_role
  on "00_auth".members(role_id);
create index if not exists idx_tenant_allowed_permissions_permission
  on "00_auth".tenant_allowed_permissions(permission_id);
create index if not exists idx_roles_tenant
  on "00_auth".roles(tenant_id);
create index if not exists idx_invites_tenant
  on "00_auth".invites(tenant_id);
create index if not exists idx_audit_log_tenant
  on "00_auth".audit_log(tenant_id, created_at desc);
