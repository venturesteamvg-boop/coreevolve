"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import {
  clearDevSessionUser,
  createDevSessionUser,
  isDevSessionEnabled,
  setDevSessionUser,
} from "@/lib/auth/dev-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  success?: string;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isValidUsername(username: string) {
  return /^[a-zA-Z0-9_]{3,30}$/.test(username);
}

function getRedirectPath(formData: FormData) {
  const next = getString(formData, "next");

  if (next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }

  return "/home";
}

export async function login(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const redirectPath = getRedirectPath(formData);

  if (isDevSessionEnabled()) {
    await setDevSessionUser(createDevSessionUser(email));
    redirect(redirectPath);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect(redirectPath);
}

export async function signup(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const username = getString(formData, "username");
  const email = getString(formData, "email");
  const password = getString(formData, "password");

  if (!username || !email || !password) {
    return { error: "Username, email, and password are required." };
  }

  const redirectPath = getRedirectPath(formData);

  if (!isValidUsername(username)) {
    return {
      error: "Username must be 3-30 characters and use only letters, numbers, or underscores.",
    };
  }

  if (isDevSessionEnabled()) {
    await setDevSessionUser(createDevSessionUser(email, username));
    redirect(redirectPath);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${env.siteUrl}/home`,
      data: {
        username,
        full_name: username,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  redirect(redirectPath);
}

export async function signInWithGoogle(formData: FormData) {
  return signInWithOAuthProvider(formData, "google");
}

export async function signInWithFacebook(formData: FormData) {
  return signInWithOAuthProvider(formData, "facebook");
}

async function signInWithOAuthProvider(formData: FormData, provider: "google" | "facebook") {
  const redirectPath = getRedirectPath(formData);

  if (isDevSessionEnabled()) {
    await setDevSessionUser(createDevSessionUser(`${provider}-user@example.com`, `${provider}_user`));
    redirect(redirectPath);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(redirectPath)}`,
    },
  });

  if (error || !data.url) {
    redirect(
      `/login?error=${encodeURIComponent(error?.message ?? `${provider} sign-in failed`)}`,
    );
  }

  redirect(data.url);
}

export async function logout() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Supabase may be unconfigured during local UI work.
  }

  await clearDevSessionUser();
  redirect("/login");
}
