import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://placeholder-project.supabase.co';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'placeholder-anon-key-development';

if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
  console.warn(
    '[TenantPortal] Running with development placeholder Supabase credentials.\n' +
      'To connect to a live Supabase project, set in setup/plugins/portals/tenant/.env:\n' +
      '  VITE_SUPABASE_URL=your_supabase_project_url\n' +
      '  VITE_SUPABASE_ANON_KEY=your_supabase_anon_key',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
