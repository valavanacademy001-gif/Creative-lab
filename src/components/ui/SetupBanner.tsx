import { AlertTriangle, Database, KeyRound, ShieldCheck } from "lucide-react";
import { getMissingEnvReport } from "@/lib/env";

export function SetupBanner() {
  const status = getMissingEnvReport();

  return (
    <div className="mx-auto my-8 max-w-3xl rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#F47A42] dark:text-amber-400" />
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Supabase Backend Credentials Not Configured
            </h2>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              Creative Lab™ strictly persists all authentication, XP ledger transactions, missions,
              QR sessions, and leaderboard rankings in Supabase PostgreSQL. No fake local data is
              simulated. Configure <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 font-mono text-xs">.env.local</code> and apply the migrations in{" "}
              <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 font-mono text-xs">supabase/migrations/</code>.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { label: "NEXT_PUBLIC_SUPABASE_URL", ok: status.supabaseUrl },
              { label: "NEXT_PUBLIC_SUPABASE_ANON_KEY", ok: status.supabaseAnonKey },
              { label: "SUPABASE_SERVICE_ROLE_KEY", ok: status.serviceRoleKey },
              { label: "QR_SIGNING_SECRET", ok: status.qrSigningSecret },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                <span className="font-mono text-slate-700 dark:text-slate-300">{item.label}</span>
                <span className={item.ok ? "font-semibold text-emerald-600" : "font-semibold text-rose-600"}>
                  {item.ok ? "Configured" : "Missing"}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Database className="h-3.5 w-3.5" /> 4 SQL migrations ready
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> RLS & server-side XP ledger enforced
            </span>
            <span className="inline-flex items-center gap-1">
              <KeyRound className="h-3.5 w-3.5" /> See DEPLOYMENT_GUIDE.md
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
