import Link from "next/link";
import { WifiOff, RefreshCw, Home } from "lucide-react";
import { Card } from "@/components/ui/DesignSystem";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F5F5] dark:bg-zinc-950 p-4">
      <Card className="max-w-md text-center p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-[#F47A42] dark:text-amber-400">
          <WifiOff className="h-7 w-7" />
        </div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          You&apos;re Currently Offline
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Creative Lab™ requires an active internet connection to verify XP transactions, load live
          missions, and sync classroom QR submissions securely with Valavan Academy.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/student"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111113] dark:bg-[#DCF966] px-5 py-2.5 text-sm font-bold text-white dark:text-[#111113]"
          >
            <RefreshCw className="h-4 w-4" /> Retry Connection
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            <Home className="h-4 w-4" /> Return Home
          </Link>
        </div>
      </Card>
    </main>
  );
}
