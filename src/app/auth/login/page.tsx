"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Sparkles, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isPublicSignupEnabled, isSupabaseConfigured } from "@/lib/env";
import { Button, Card, AlertBanner } from "@/components/ui/DesignSystem";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === "account_suspended"
      ? "Your academy account is currently suspended. Contact a Valavan Academy administrator."
      : null
  );

  const configured = isSupabaseConfigured();
  const signupEnabled = isPublicSignupEnabled();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Supabase environment variables are not configured yet. See .env.example.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        setError(signInError?.message || "Invalid email or password.");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, status")
        .eq("id", data.user.id)
        .single();

      if (!profile) {
        setError("Profile record missing. Please ask your academy administrator to provision your profile.");
        return;
      }

      if (profile.status !== "active") {
        await supabase.auth.signOut();
        setError("Your account is suspended. Please contact Valavan Academy.");
        return;
      }

      if (redirectTarget && redirectTarget.startsWith("/")) {
        router.push(redirectTarget);
      } else if (profile.role === "admin") {
        router.push("/admin");
      } else if (profile.role === "trainer") {
        router.push("/trainer");
      } else {
        router.push("/student");
      }
      router.refresh();
    } catch {
      setError("Unexpected authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111113] text-[#DCF966] font-bold shadow-sm">
          <Sparkles className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
          Sign in to Creative Lab™
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Valavan Academy · Students &amp; Administrators
        </p>
      </div>

      {!configured && (
        <div className="mb-4">
          <AlertBanner
            tone="info"
            title="Configuration Required"
            message="Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to enable login."
          />
        </div>
      )}

      {error && (
        <div className="mb-4">
          <AlertBanner tone="error" message={error} />
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
          >
            Academy Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@valavan.academy"
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-zinc-900 dark:text-white focus:border-[#F47A42] focus:outline-none focus:ring-2 focus:ring-[#F47A42]/20"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Password
            </label>
            <Link
              href="/auth/reset-password"
              className="text-xs font-semibold text-[#F47A42] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 py-2.5 pl-10 pr-10 text-sm text-zinc-900 dark:text-white focus:border-[#F47A42] focus:outline-none focus:ring-2 focus:ring-[#F47A42]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Enter Creative Lab
        </Button>
      </form>

      <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-4 text-center text-xs text-slate-500 dark:text-slate-400">
        {signupEnabled ? (
          <span>Public registration is enabled. Contact admin for batch assignment.</span>
        ) : (
          <span>
            Academy-controlled enrollment. New student & trainer accounts are created by Valavan
            Academy administrators.
          </span>
        )}
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F5F5] dark:bg-zinc-950 p-4">
      <Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />}>
        <LoginFormInner />
      </Suspense>
    </main>
  );
}
