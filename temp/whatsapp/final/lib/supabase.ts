import { createClient } from '@supabase/supabase-js';

// ── Dynamic Supabase client (credentials from onboard form) ───
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _client: ReturnType<typeof createClient> | null = null;
let _lastUrl = '';
let _lastKey = '';

export function getSupabaseClient(url: string, anonKey: string) {
  if (!url || !anonKey) throw new Error('Supabase URL and anon key are required. Please connect first.');
  if (_client && url === _lastUrl && anonKey === _lastKey) return _client;
  _client = createClient(url, anonKey, { auth: { persistSession: false } });
  _lastUrl = url;
  _lastKey = anonKey;
  return _client;
}

// Helper: RPC on main_Whatsapp_action
export async function rpcAction(url: string, anonKey: string, action: string, payload: Record<string, unknown> = {}): Promise<unknown> {
  const client = getSupabaseClient(url, anonKey);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (client as any).schema('00_Whatsapp').rpc('main_whatsapp_action', {
    p_action: action,
    p_payload: payload,
  });
  if (error) throw new Error(error.message);
  return data;
}

// Helper: RPC on main_Whatsapp_security
export async function rpcSecurity(url: string, anonKey: string, action: string, payload: Record<string, unknown> = {}): Promise<unknown> {
  const client = getSupabaseClient(url, anonKey);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (client as any).schema('00_Whatsapp').rpc('main_whatsapp_security', {
    p_action: action,
    p_payload: payload,
  });
  if (error) throw new Error(error.message);
  return data;
}
