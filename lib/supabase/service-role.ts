import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceRoleEnv } from "@/lib/env";
import type { Database } from "@/types/supabase";

export function createSupabaseServiceRoleClient() {
  const supabaseEnv = getSupabaseServiceRoleEnv();

  if (!supabaseEnv) {
    return null;
  }

  return createClient<Database>(
    supabaseEnv.supabaseUrl,
    supabaseEnv.supabaseServiceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}
