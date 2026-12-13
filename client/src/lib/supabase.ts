import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseKey = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
)?.trim();

export const supabaseConfigError =
  !supabaseUrl || !supabaseKey
    ? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY environment variables.'
    : null;

export const supabase: SupabaseClient = supabaseConfigError
  ? (new Proxy(
      {},
      {
        get() {
          throw new Error(supabaseConfigError);
        },
      }
    ) as SupabaseClient)
  : createClient(supabaseUrl!, supabaseKey!);
