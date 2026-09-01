import { createClient } from '@supabase/supabase-js';

// ---------------------------------------------------------------------------
// Singleton Supabase client for the Developer Portal.
//
// This is the ONLY place in the portal that may call `createClient()`. Every
// other module (OrchestratorProvider, plugin screens, hooks) must import the
// `supabase` instance exported below rather than constructing its own client.
// ---------------------------------------------------------------------------

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://placeholder-project.supabase.co';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'placeholder-anon-key-development';

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.warn(
    '[DeveloperPortal] Running with development placeholder Supabase credentials.\n' +
      'To connect to a live Supabase project, set in setup/plugins/portals/developer/.env:\n' +
      '  VITE_SUPABASE_URL=your_supabase_project_url\n' +
      '  VITE_SUPABASE_ANON_KEY=your_supabase_anon_key',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
