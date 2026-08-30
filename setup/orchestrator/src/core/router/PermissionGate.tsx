import React, { useContext } from 'react';
import { TenantContextReactContext } from '../session/useTenantContext';

export interface PermissionGateProps {
  /** Permission key to re-check at render time. Omit to always allow. */
  permission?: string;
  /** Rendered when the permission check fails. Defaults to NoAccessBanner. */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Default fallback shown when a permission check fails and no custom
 * `fallback` was supplied. Deliberately plain/unstyled by any plugin so
 * it renders correctly even if Theme itself is unavailable.
 */
export function NoAccessBanner(): React.JSX.Element {
  return (
    <div
      role="status"
      style={{
        border: '1px solid #ddd',
        borderRadius: 8,
        padding: '16px 20px',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
        color: '#555',
      }}
    >
      You don&rsquo;t have permission to view this.
    </div>
  );
}

/**
 * Re-checks `permission` against the live `TenantContext` at render time
 * — not just at Plugin Registry activation time — so a mid-session
 * permission revocation (propagated via RealtimeSync) hides the content
 * immediately without waiting for a route change. Never throws; always
 * renders either `children` or a fallback.
 */
export function PermissionGate({
  permission,
  fallback,
  children,
}: PermissionGateProps): React.JSX.Element {
  // Use the raw context (not the throwing hook) so routes without a
  // requiredPermission render correctly even when unauthenticated.
  const tenant = useContext(TenantContextReactContext);

  // No permission required → always render children regardless of auth state.
  if (!permission) return <>{children}</>;

  // Permission required but no session → show fallback (not an error).
  if (!tenant) return <>{fallback ?? <NoAccessBanner />}</>;

  // Permission required, session present → check it.
  if (!tenant.hasPermission(permission)) {
    return <>{fallback ?? <NoAccessBanner />}</>;
  }

  return <>{children}</>;
}
