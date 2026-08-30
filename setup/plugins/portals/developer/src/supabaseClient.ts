import { createClient } from '@supabase/supabase-js';

// ---------------------------------------------------------------------------
// Singleton Supabase client for the Developer Portal.
//
// This is the ONLY place in the portal that may call `createClient()`. Every
// other module (OrchestratorProvider, plugin screens, hooks) must import the
// `supabase` instance exported below rather than constructing its own client.
// ---------------------------------------------------------------------------

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Fail fast at module load time (not at first runtime call) so a missing
// .env file surfaces as a clear, actionable error instead of a mysterious
// "undefined" deep inside the Supabase SDK.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '[DeveloperPortal] Missing required environment variables.\n' +
      'Create a .env file in setup/plugins/portals/developer/ with:\n' +
      '  VITE_SUPABASE_URL=your_supabase_project_url\n' +
      '  VITE_SUPABASE_ANON_KEY=your_supabase_anon_key',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
