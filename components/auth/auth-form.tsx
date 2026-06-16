"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { login, signup, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

type AuthFormProps = {
  mode: "login" | "signup";
};

const initialState: AuthFormState = {};

export function AuthForm({ mode }: AuthFormProps) {
  const searchParams = useSearchParams();
  const [state, action, pending] = useActionState(
    mode === "login" ? login : signup,
    initialState,
  );
  const next = searchParams.get("next") ?? "/";
  const isLogin = mode === "login";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {!isLogin ? (
        <label className="block space-y-2 text-sm font-medium">
          <span>Username</span>
          <input
            name="username"
            required
            className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition focus:border-foreground"
            placeholder="yourname"
          />
        </label>
      ) : null}

      <label className="block space-y-2 text-sm font-medium">
        <span>Email</span>
        <input
          name="email"
          type="email"
          required
          className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition focus:border-foreground"
          placeholder="you@example.com"
        />
      </label>

      <label className="block space-y-2 text-sm font-medium">
        <span>Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition focus:border-foreground"
          placeholder="At least 6 characters"
        />
      </label>

      {state.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      {state.success ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      ) : null}

      <Button className="w-full" disabled={pending}>
        {pending ? "Please wait..." : isLogin ? "Log in" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {isLogin ? "New to CoreEvolve?" : "Already have an account?"}{" "}
        <Link
          href={isLogin ? "/signup" : "/login"}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {isLogin ? "Sign up" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
