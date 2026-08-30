Here is an explanation of both operational best practices with real-world scenarios and concrete code examples:

---

### 1. Rate Limiting (Preventing Email Spam & Flooding)

#### The Problem / Scenario:
Suppose a malicious user who has `team.manage` privileges (or an attacker with a compromised team token) writes a simple script:
```javascript
// Malicious script
for (let i = 0; i < 5000; i++) {
  fetch('/functions/v1/edge_auth_tenant_invite_member', {
    method: 'POST',
    body: JSON.stringify({ tenantId, email: `victim${i}@gmail.com`, roleId })
  });
}
```
* **Consequences**:
  1. Your **Resend / Email API quota is exhausted** in seconds, incurring unexpected billing costs.
  2. Your sender domain's **email deliverability reputation drops**, causing legitimate emails to land in spam folders.
  3. Your `invites` and `audit_log` tables get flooded with thousands of garbage rows.

#### How to Implement It (Example):

##### Option A: Inside the Edge Function using Upstash Redis / Ratelimit
You can limit how many invites an individual user or tenant can send within a timeframe (e.g., **maximum 10 invites per minute per tenant**):

```typescript
// Inside edge_auth_tenant_invite_member/index.ts
import { Ratelimit } from 'npm:@upstash/ratelimit';
import { Redis } from 'npm:@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per 1 minute
});

Deno.serve(async (req) => {
  // ... after extracting caller user ID ...
  const { success } = await ratelimit.limit(`invite:${callerData.user.id}`);
  if (!success) {
    return new Response(JSON.stringify({ error: 'Too many invites sent. Please wait a minute.' }), {
      status: 429,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
  // ... continue normal invite logic ...
});
```

##### Option B: Cloudflare / Gateway Rules
If using Cloudflare in front of Supabase:
* Set a **WAF Rate Limiting Rule**: Limit requests to `*/functions/v1/*` from the same IP to `20 requests / minute`.

---

### 2. Audit Log Retention (Preventing Uncontrolled Database Growth)

#### The Problem / Scenario:
Every insert, update, or delete on `members`, `roles`, `role_permissions`, and `invites` writes a JSON snapshot into `00_auth.audit_log`.

* In an active production app:
  * 1,000 tenants changing permissions, inviting staff, and updating roles = **tens of thousands of audit rows per day**.
  * Over 1–2 years, `audit_log` could grow to **millions of rows (GBs of storage)**, increasing database backup times and storage costs.

#### How to Implement It (Example):

##### Example: Automated 90-Day Cleanup Job with `pg_cron`
You can create a retention maintenance function and schedule it to run automatically every night at 2:00 AM using Supabase's `pg_cron` extension:

```sql
-- 1. Create a retention cleanup helper
create or replace function "00_auth".cron_cleanup_old_audit_logs(retention_days int default 90)
returns int
language plpgsql
security definer
set search_path = "00_auth", public
as $$
declare
  v_deleted_count int;
begin
  delete from "00_auth".audit_log
  where created_at < (now() - (retention_days || ' days')::interval);
  
  get diagnostics v_deleted_count = row_count;
  return v_deleted_count;
end;
$$;

-- 2. Schedule with pg_cron (runs every night at 2 AM UTC)
select cron.schedule(
  'cleanup-old-audit-logs',
  '0 2 * * *',
  $$ select "00_auth".cron_cleanup_old_audit_logs(90); $$
);
```

##### For Enterprise / Compliance (HIPAA, SOC2):
If regulations require you to keep audit logs for 1–5 years:
1. Export logs older than 30 days to **cold storage** (e.g. AWS S3, Google Cloud Storage, or Supabase Storage bucket as compressed JSON/Parquet).
2. Prune the active database table to keep the primary PostgreSQL database lean and fast.