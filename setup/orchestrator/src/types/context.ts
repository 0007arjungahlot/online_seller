/**
 * NOTE ON SOURCE-OF-TRUTH SHAPES:
 * `setup/plugins/auth/supabase/migrations/0001_auth_schema.sql` and
 * `0003_auth_main_functions.sql` were not available at implementation time.
 * The shapes below follow the architecture spec's stated contract
 * (`main_auth_get_my_permissions` returns rows of `{ permission_id: string }`,
 * consumed here as an O(1) `Set<string>`) and standard multi-tenant naming
 * (`tenant_id`, `role_id`, `user_id`). If the actual migration files use
 * different column names, update `SessionEngine.ts`'s RPC mapping and these
 * two interfaces together — they are the only two places tenant/permission
 * shape is assumed.
 */

/** A single tenant membership the current user belongs to. */
export interface TenantMembership {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  roleId: string;
  roleName: string;
}

/** Identity of the authenticated user, independent of active tenant. */
export interface UserContext {
  userId: string;
  email: string | null;
}

/**
 * O(1) permission lookup for the active tenant. Always a Set — never an
 * array requiring `.includes()`, per the architecture's performance rule.
 */
export interface PermissionContext {
  permissions: ReadonlySet<string>;
  hasPermission: (permission: string) => boolean;
}

/**
 * Immutable, read-only context exposed to every plugin. Produced by
 * SessionEngine, deep-frozen before being handed to any plugin code.
 * Plugins may read every field but cannot mutate this object — attempting
 * to assign a property throws in strict mode because it is `Object.freeze`d.
 */
export interface TenantContext {
  readonly user: Readonly<UserContext>;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly tenantSlug: string;
  readonly roleId: string;
  readonly roleName: string;
  readonly permissions: ReadonlySet<string>;
  readonly hasPermission: (permission: string) => boolean;
}

/** Lifecycle state of the Tenant Switcher State Machine. */
export enum SwitcherState {
  Idle = 'IDLE',
  Switching = 'SWITCHING',
  Error = 'ERROR',
}

/** Top-level readiness state surfaced to AppShellLayout. */
export enum OrchestratorState {
  Loading = 'LOADING',
  Unauthenticated = 'UNAUTHENTICATED',
  Ready = 'READY',
}
