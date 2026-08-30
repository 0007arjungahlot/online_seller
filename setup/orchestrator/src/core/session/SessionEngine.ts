import type { SupabaseClient } from '@supabase/supabase-js';
import type { TenantContext, TenantMembership } from '../../types/context';

const LAST_TENANT_STORAGE_KEY = 'lastTenantId';

export interface KnownTenantSlug {
  tenantId: string;
  slug: string;
}

export interface SessionEngineConfig {
  supabase: SupabaseClient;
  /** Full list of tenant slugs known to this deployment, used to resolve
   * the active tenant from a URL subdomain (Subsystem 1, priority 1). */
  knownTenantSlugs: KnownTenantSlug[];
  /** Current location, injected so this class stays testable outside a
   * browser (falls back to `window.location` when omitted). */
  location?: { hostname: string; pathname: string };
}

/**
 * Bootstraps identity + tenant + permissions for the active session.
 * Implements Subsystem 1 of ARCHITECTURE_ORCHESTRATOR.md: resolves the
 * active tenant in strict priority order, fetches permissions via the
 * `00_auth` RPC, and exposes an immutable TenantContext.
 */
export class SessionEngine {
  constructor(private readonly config: SessionEngineConfig) {}

  /**
   * Resolves the active tenant id using, in order: URL subdomain, route
   * path param (`/t/:tenantSlug`), `localStorage.lastTenantId`, then the
   * user's first membership as a final fallback.
   */
  resolveTenantId(memberships: TenantMembership[]): string | null {
    const location = this.config.location ?? window.location;

    const hostname = location.hostname;
    const subdomain = hostname.split('.')[0];
    const bySubdomain = this.config.knownTenantSlugs.find((t) => t.slug === subdomain);
    if (bySubdomain) return bySubdomain.tenantId;

    const pathMatch = /^\/t\/([^/]+)/.exec(location.pathname);
    if (pathMatch) {
      const slug = pathMatch[1];
      const byPath = this.config.knownTenantSlugs.find((t) => t.slug === slug);
      if (byPath) return byPath.tenantId;
    }

    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(LAST_TENANT_STORAGE_KEY);
      if (stored && memberships.some((m) => m.tenantId === stored)) return stored;
    }

    return memberships[0]?.tenantId ?? null;
  }

  /** Persists the resolved tenant id so the next session bootstrap can
   * fall back to it if no subdomain/path param is present. */
  persistTenantId(tenantId: string): void {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LAST_TENANT_STORAGE_KEY, tenantId);
    }
  }

  /**
   * Confirms the authenticated user's identity via Supabase. Returns
   * `null` if there is no valid session (caller should render
   * `OrchestratorState.Unauthenticated`).
   */
  async getUserId(): Promise<string | null> {
    try {
      const userPromise = this.config.supabase.auth.getUser();
      const timeoutPromise = new Promise<{ data: { user: null }; error: Error }>((resolve) =>
        setTimeout(() => resolve({ data: { user: null }, error: new Error('Auth timeout') }), 800),
      );
      const { data, error } = await Promise.race([userPromise, timeoutPromise]);
      if (error || !data?.user) return null;
      return data.user.id;
    } catch {
      return null;
    }
  }

  /**
   * Fetches every tenant the user belongs to, by querying `00_auth.members`
   * directly. Used both for initial tenant resolution and for populating
   * the Tenant Switcher's `allTenants` list.
   */
  async getMemberships(userId: string): Promise<TenantMembership[]> {
    const { data, error } = await this.config.supabase
      .schema('00_auth')
      .from('members')
      .select('tenant_id, role_id, tenants(name, slug), roles(name)')
      .eq('user_id', userId);

    if (error || !data) return [];

    return data.map((row: Record<string, unknown>) => {
      const tenant = row.tenants as { name?: string; slug?: string } | null;
      const role = row.roles as { name?: string } | null;
      return {
        tenantId: String(row.tenant_id),
        tenantName: tenant?.name ?? '',
        tenantSlug: tenant?.slug ?? '',
        roleId: String(row.role_id),
        roleName: role?.name ?? '',
      };
    });
  }

  /**
   * Calls `00_auth.main_auth_get_my_permissions(tenant_id)` and builds a
   * frozen `TenantContext`. The RPC returns rows of `{ permission_id }`;
   * they are collapsed into a `Set<string>` for O(1) `hasPermission`
   * lookups rather than an array requiring `.includes()`.
   */
  async buildTenantContext(
    userId: string,
    userEmail: string | null,
    membership: TenantMembership,
  ): Promise<TenantContext> {
    const { data, error } = await this.config.supabase
      .schema('00_auth')
      .rpc('main_auth_get_my_permissions', { target_tenant_id: membership.tenantId });

    if (error) {
      throw new Error(`[SessionEngine] main_auth_get_my_permissions failed: ${error.message}`);
    }

    const rows = (data ?? []) as Array<{ permission_id: string }>;
    const permissions = new Set(rows.map((row) => row.permission_id));

    const context: TenantContext = {
      user: Object.freeze({ userId, email: userEmail }),
      tenantId: membership.tenantId,
      tenantName: membership.tenantName,
      tenantSlug: membership.tenantSlug,
      roleId: membership.roleId,
      roleName: membership.roleName,
      permissions,
      hasPermission: (permission: string) => permissions.has(permission),
    };

    return deepFreeze(context);
  }
}

/** Recursively freezes an object graph so plugins cannot mutate any part
 * of the TenantContext they are handed, including nested `user` object. */
function deepFreeze<T extends object>(obj: T): Readonly<T> {
  Object.getOwnPropertyNames(obj).forEach((key) => {
    const value = (obj as Record<string, unknown>)[key];
    if (value && typeof value === 'object' && !Object.isFrozen(value) && !(value instanceof Set)) {
      deepFreeze(value as object);
    }
  });
  return Object.freeze(obj);
}
