import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export interface RealtimeSyncConfig {
  supabase: SupabaseClient;
  userId: string;
  onPermissionsChanged: () => void;
}

/**
 * Subscribes to real-time changes on `00_auth.members` (filtered to the
 * current user) and `00_auth.role_permissions`. Any insert/update/delete
 * on either invokes `onPermissionsChanged`, which the Session Engine uses
 * to refetch permissions and trigger a Plugin Registry re-evaluation —
 * this is what makes permission revocation propagate within seconds
 * instead of waiting for the user's next page refresh. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 1.
 */
export class RealtimeSync {
  private membersChannel: RealtimeChannel | null = null;
  private rolePermissionsChannel: RealtimeChannel | null = null;

  constructor(private readonly config: RealtimeSyncConfig) {}

  subscribe(): void {
    const { supabase, userId, onPermissionsChanged } = this.config;

    this.membersChannel = supabase
      .channel(`00_auth:members:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: '00_auth',
          table: 'members',
          filter: `user_id=eq.${userId}`,
        },
        () => onPermissionsChanged(),
      )
      .subscribe();

    this.rolePermissionsChannel = supabase
      .channel('00_auth:role_permissions')
      .on(
        'postgres_changes',
        { event: '*', schema: '00_auth', table: 'role_permissions' },
        () => onPermissionsChanged(),
      )
      .subscribe();
  }

  /** Removes both channels cleanly. Must be called on session teardown
   * (component unmount, sign-out, or before re-subscribing) to prevent
   * duplicate subscriptions and memory leaks. */
  unsubscribe(): void {
    this.membersChannel?.unsubscribe();
    this.rolePermissionsChannel?.unsubscribe();
    this.membersChannel = null;
    this.rolePermissionsChannel = null;
  }
}
