import type { PostgrestError } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/errors";

export function throwDbError(error: PostgrestError | null, fallback = "Database request failed.") {
  if (!error) {
    return;
  }

  if (error.code === "PGRST116") {
    throw new ApiError(404, "NOT_FOUND", "Resource not found.");
  }

  if (error.code === "23505") {
    throw new ApiError(409, "CONFLICT", "Resource already exists.");
  }

  if (error.code === "23503") {
    throw new ApiError(400, "INVALID_REFERENCE", "Referenced resource does not exist.");
  }

  if (error.code === "42501") {
    throw new ApiError(403, "FORBIDDEN", "You do not have permission for this action.");
  }

  throw new ApiError(500, "DATABASE_ERROR", error.message || fallback);
}
