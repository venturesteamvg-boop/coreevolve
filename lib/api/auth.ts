import { ApiError } from "@/lib/api/errors";
import { ensureProfileForUser } from "@/lib/db/profiles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireApiUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required.");
  }

  await ensureProfileForUser(user);

  return user;
}

export async function requireApiAdmin() {
  const user = await requireApiUser();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data?.role !== "admin") {
    throw new ApiError(403, "FORBIDDEN", "Admin access required.");
  }

  return user;
}
