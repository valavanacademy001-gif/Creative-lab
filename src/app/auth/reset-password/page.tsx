"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { AlertBanner, Button, Card } from "@/components/ui/DesignSystem";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!isSupabaseConfigured()) {
      setStatus({ tone: "error", message: "Supabase is not configured yet." });
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/auth/callback?next=/auth/update-password`,
      });
      if (error) {
        setStatus({ tone: "error", message: error.message });
      } else {
        setStatus({
          tone: "success",
          message: "Password reset link sent! Check your academy email inbox.",
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F5F5] dark:bg-zinc-950 p-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link
          href="/auth/login"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Reset Password
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Enter your Valavan Academy email to receive a secure recovery link.
        </p>

        {status && (
          <div className="mt-4">
            <AlertBanner tone={status.tone} message={status.message} />
          </div>
        )}

        <form onSubmit={handleReset} className="mt-5 space-y-4">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@valavan.academy"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full" size="lg">
            Send Recovery Link
          </Button>
        </form>
      </Card>
    </main>
  );
}
