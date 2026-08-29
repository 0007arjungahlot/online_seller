import type { SupabaseClient } from '@supabase/supabase-js';
import type { BackendTriggerPayload } from '../../types/events';

/**
 * The durable, server-side half of the Dual Event Channel System.
 * Any workflow that must survive a browser close (WhatsApp send, PDF
 * receipt generation, email) goes through here, never through the
 * in-memory EventBus. See ARCHITECTURE_ORCHESTRATOR.md Subsystem 6.
 */
export class BackendTriggerBridge {
  constructor(private readonly supabase: SupabaseClient) {}

  /**
   * Invokes a Supabase Edge Function by name with `payload` as its body.
   * Never throws — network and function errors alike are captured into
   * the returned `{ data, error }` shape so callers don't need try/catch
   * at every call site.
   */
  async trigger<T = unknown>(fnName: string, payload: unknown): Promise<BackendTriggerPayload<T>> {
    try {
      const { data, error } = await this.supabase.functions.invoke<T>(fnName, {
        body: payload as Record<string, unknown>,
      });
      if (error) {
        return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
      }
      return { data: (data ?? null) as T | null, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err : new Error(String(err)) };
    }
  }
}
