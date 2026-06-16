import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

export const DEV_SESSION_COOKIE = "ce_dev_session";

export function isDevSessionEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_SUPABASE_URL === undefined;
}

export type DevSessionUser = {
  id: string;
  email: string;
  user_metadata: {
    username: string;
  };
};

export function createDevSessionUser(email: string, username?: string): DevSessionUser {
  const fallbackUsername = email.split("@")[0] || "writer";

  return {
    id: "dev-user",
    email,
    user_metadata: {
      username: username || fallbackUsername,
    },
  };
}

export async function getDevSessionUser() {
  if (!isDevSessionEnabled()) {
    return null;
  }

  const cookieStore = await cookies();
  const value = cookieStore.get(DEV_SESSION_COOKIE)?.value;

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as DevSessionUser;
  } catch {
    return null;
  }
}

export async function setDevSessionUser(user: DevSessionUser) {
  if (!isDevSessionEnabled()) {
    return;
  }

  const cookieStore = await cookies();

  cookieStore.set(DEV_SESSION_COOKIE, JSON.stringify(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearDevSessionUser() {
  const cookieStore = await cookies();
  cookieStore.delete(DEV_SESSION_COOKIE);
}

export function getDevSessionUserFromRequest(request: NextRequest) {
  if (!isDevSessionEnabled()) {
    return null;
  }

  const value = request.cookies.get(DEV_SESSION_COOKIE)?.value;

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as DevSessionUser;
  } catch {
    return null;
  }
}

export function clearDevSessionCookie(response: NextResponse) {
  response.cookies.delete(DEV_SESSION_COOKIE);
}
