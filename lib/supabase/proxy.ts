import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getDevSessionUserFromRequest } from "@/lib/auth/dev-session";
import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/supabase";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });
  const devUser = getDevSessionUserFromRequest(request);

  if (devUser) {
    return { response, user: devUser };
  }

  const supabaseEnv = getSupabaseEnv();

  if (!supabaseEnv) {
    return { response, user: null };
  }

  const supabase = createServerClient<Database>(supabaseEnv.supabaseUrl, supabaseEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
