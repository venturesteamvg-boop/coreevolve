import { redirect } from "next/navigation";
import { getDevSessionUser } from "@/lib/auth/dev-session";
import { getSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getCurrentUser() {
  const devUser = await getDevSessionUser();

  if (devUser) {
    return devUser;
  }

  if (!getSupabaseEnv()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}
