import { createClient } from '@supabase/supabase-js'

/**
 * Admin client using service role key
 * Only use this on the server side for privileged operations
 * Never expose SUPABASE_SERVICE_ROLE_KEY to the client
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
