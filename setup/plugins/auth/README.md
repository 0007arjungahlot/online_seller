# Tenant Authorization plugin — backend only

2-tier RBAC/entitlements: the Developer (`platform_admins`) decides which
permissions a tenant is entitled to; the Tenant Owner creates roles for
their own staff, but can only assign permissions the Developer unlocked.

## One-time setup (required before anything works)

Supabase's API layer only exposes the `public` schema by default. Add
`00_auth` to it, or every `.rpc()` / `.schema('00_auth').from(...)` call
from the client will 404:

**Dashboard → Project Settings → API → Exposed schemas → add `00_auth`**

## Layout

```
supabase/
  migrations/
    0001_auth_schema.sql            # schema "00_auth" + tables + indexes
    0002_auth_helper_functions.sql  # helper_auth_* — internal building blocks
    0003_auth_main_functions.sql    # main_auth_* — the public API, 9 functions
    0004_auth_triggers.sql          # trigger_auth_* — row-level enforcement + audit
    0005_auth_rls.sql               # RLS policies, every table
    0006_auth_seed.sql              # starter permission catalog
    0007_auth_grants.sql            # schema USAGE + table DML grants
  functions/
    edge_auth_developer_manage_platform_admin/  # SERVICE ROLE (the only one)
    edge_auth_developer_provision_tenant/       # anon key (Resend email dispatch)
    edge_auth_tenant_invite_member/             # anon key (Resend email dispatch)
```

Run migrations in order — each file depends on objects from the one(s)
before it.

## Edge Function Environment Variables

- `SUPABASE_URL`, `SUPABASE_ANON_KEY` (automatically set by Supabase)
- `SUPABASE_SERVICE_ROLE_KEY` (used solely by `edge_auth_developer_manage_platform_admin`)
- `RESEND_API_KEY` (optional, for email dispatch via Resend)
- `EMAIL_FROM` (e.g. `noreply@yourdomain.com`)
- `APP_URL` (e.g. `https://app.yourdomain.com`, for building invite links)

## Naming scheme

- **Schema**: everything lives in `"00_auth"` (quoted everywhere it's
  referenced — a schema name starting with a digit needs quoting). The
  `00_` is cosmetic, just sorts it to the top of any schema list.
- **`helper_auth_*`**: internal building blocks. Not a public API — most
  are unreachable by a client directly (`REVOKE EXECUTE FROM PUBLIC`, no
  grant to `authenticated`). The two exceptions
  (`helper_auth_is_platform_admin`, `helper_auth_is_tenant_member`) are
  granted to `authenticated` because RLS policies call them directly, not
  just other functions.
- **`main_auth_*`**: the entire public API. Nine functions, each covering
  one distinct authorization boundary. Every one does its permission check
  first, calls whatever helpers it needs, and returns exactly once at the
  end (`RETURN QUERY` as the last statement) — that's the atomicity rule:
  one Postgres function is one transaction, so a `main_auth_*` call either
  fully lands or fully doesn't.
- **`trigger_auth_*`**: row-level enforcement that doesn't need a grant —
  the database invokes these automatically on DML, not via a role calling
  them. They enforce the same rules the main functions already check, as
  defense in depth against anyone writing to these tables directly.
- **`edge_auth_developer_*`** / **`edge_auth_tenant_*`**: the two edge
  functions, named by which side of the 2-tier model calls them.

## Why the invite flow doesn't use the service role

The obvious way to invite someone is `auth.admin.inviteUserByEmail` — but
that's Admin-API-only, which means service role, which means it can't live
on the tenant side if service role is supposed to stay developer-only.

Instead, inviting someone (`main_auth_invite_member`) just writes a row to
`"00_auth".invites` — a plain, RLS-protected table insert, no `auth.users`
involved. The invited person signs up on their own, whenever they want,
through completely normal Supabase Auth (anon key). Once logged in, they
call `main_auth_accept_invite`, which matches the invite to their account
by email and finalizes their `members` row. Nothing in this path ever
needs elevated privileges.

The same pattern is used for `main_auth_provision_tenant` (Developer
creates a tenant for a customer) — it also just writes an invite row for
the owner's email, no service role needed there either.

## Where the service role actually gets used, and why only there

**`edge_auth_developer_manage_platform_admin`** — granting/revoking
platform-admin status. This is the one operation that can't avoid the
Admin API: you're looking up a user by email who may already have an
account from using an entirely different tenant, and `auth.users` isn't
queryable by an RLS-scoped client at all. It's also, not coincidentally,
the single most sensitive action in the whole system — root-level trust —
so restricting service-role usage to exactly this one function means the
service role's blast radius is as small as it can possibly be. No other
function in this plugin touches it.

The very first platform admin has to be inserted directly via the SQL
editor once (no admin exists yet to call this function) — every admin
after that goes through it.

## Deploying

```bash
supabase db push
supabase functions deploy edge_auth_developer_manage_platform_admin
supabase functions deploy edge_auth_developer_provision_tenant
supabase functions deploy edge_auth_tenant_invite_member
```

## Testing checklist

- [ ] Insert yourself into `"00_auth".platform_admins` directly via SQL,
      confirm `select "00_auth".helper_auth_is_platform_admin()` returns
      true for your session.
- [ ] Call `main_auth_onboard_tenant('Test Co', 'test-co')` as a non-admin
      — confirm it creates the tenant, an Owner role with the 3 default
      permissions, and adds you as a member, all in one call.
- [ ] As the Developer, grant `orders.write` to that tenant via
      `tenant_allowed_permissions` — confirm the Owner role picks it up
      automatically in `role_permissions`.
- [ ] Revoke it — confirm it disappears from every role in the tenant that
      had it.
- [ ] As the Owner, call `main_auth_create_role` with a permission the
      Developer hasn't unlocked — confirm it raises before inserting
      anything (no partial role left behind).
- [ ] Call `main_auth_invite_member` for a new email, then in a second
      session sign up with that exact email (anon key, normal signup) and
      call `main_auth_accept_invite` with the returned invite id — confirm
      membership lands with the right role, and that accepting with a
      *different* logged-in email is rejected.
- [ ] Deploy `edge_auth_developer_provision_tenant` and
      `edge_auth_tenant_invite_member`, confirm both work with only the
      anon key configured (no `SUPABASE_SERVICE_ROLE_KEY` in their env) —
      if either fails without it, something's reaching for the service
      role it shouldn't need.
- [ ] Deploy `edge_auth_developer_manage_platform_admin`, confirm a
      non-admin gets 403, and an admin granting/revoking an existing
      user's status by email works and shows up in `audit_log`.
