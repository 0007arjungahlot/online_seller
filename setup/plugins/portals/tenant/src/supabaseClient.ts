import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '[TenantPortal] Missing required environment variables.\n' +
      'Create a .env file in setup/plugins/portals/tenant/ with:\n' +
      '  VITE_SUPABASE_URL=your_supabase_project_url\n' +
      '  VITE_SUPABASE_ANON_KEY=your_supabase_anon_key',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
