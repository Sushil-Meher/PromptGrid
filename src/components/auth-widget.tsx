"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

type Mode = "closed" | "signin" | "signup" | "forgot";

export function AuthWidget() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<Mode>("closed");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  function openForm(next: Mode) {
    setMode(next);
    setError(null);
    setPassword("");
    setResetSent(false);
    setConfirmSent(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const supabase = createClient();

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setPending(false);
      if (error) {
        setError(error.message);
        return;
      }
      setResetSent(true);
      return;
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.updateUser({ email, password });
      setPending(false);

      if (error) {
        setError(error.message);
        return;
      }

      if (data.user?.new_email) {
        setConfirmSent(true);
        return;
      }

      setMode("closed");
      router.refresh();
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);

    if (error) {
      setError(error.message);
      return;
    }

    setMode("closed");
    router.refresh();
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  }

  const isRealUser = !!user && !user.is_anonymous;

  if (isRealUser) {
    return (
      <div className="flex shrink-0 items-center gap-3 text-sm">
        <span className="hidden text-neutral-500 sm:inline">{user.email}</span>
        <Link
          href="/profile"
          className="rounded-full border border-neutral-200 px-4 py-2 font-medium text-neutral-900 hover:bg-neutral-100"
        >
          Profile
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="rounded-full border border-neutral-200 px-4 py-2 font-medium text-neutral-900 hover:bg-neutral-100"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="relative shrink-0">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => openForm("signin")}
          className="rounded-full border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => openForm("signup")}
          className="rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Create account
        </button>
      </div>

      {mode !== "closed" && (
        <div className="absolute right-0 top-12 z-20 w-72 rounded-xl border border-neutral-200 bg-white p-4 shadow-lg">
          {mode === "forgot" && resetSent ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-neutral-900">Check your email</p>
              <p className="text-xs text-neutral-500">
                If an account exists for {email}, a password reset link is on its way.
              </p>
              <button
                type="button"
                onClick={() => openForm("signin")}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                Back to sign in
              </button>
            </div>
          ) : mode === "signup" && confirmSent ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-neutral-900">Confirm your email</p>
              <p className="text-xs text-neutral-500">
                We sent a confirmation link to {email}. Click it to finish creating your
                account.
              </p>
              <button
                type="button"
                onClick={() => openForm("signin")}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <p className="text-sm font-medium text-neutral-900">
                {mode === "signup"
                  ? "Create an account"
                  : mode === "forgot"
                    ? "Reset your password"
                    : "Sign in"}
              </p>
              <input
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
              />
              {mode !== "forgot" && (
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400"
                />
              )}
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => openForm("forgot")}
                  className="-mt-1 self-end text-xs text-neutral-500 hover:text-neutral-900"
                >
                  Forgot password?
                </button>
              )}
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
              >
                {pending
                  ? "Please wait…"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Sign in"}
              </button>
              {mode !== "forgot" && (
                <button
                  type="button"
                  onClick={() => openForm(mode === "signup" ? "signin" : "signup")}
                  className="text-xs text-neutral-500 hover:text-neutral-900"
                >
                  {mode === "signup"
                    ? "Already have an account? Sign in"
                    : "New here? Create an account"}
                </button>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
