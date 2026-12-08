import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Sparkles,
  Gamepad2,
  QrCode,
  Compass,
  ShieldCheck,
  ArrowRight,
  Settings,
  Flame,
  Layers,
} from "lucide-react";
import { getAuthContext, getHomeRouteForRole } from "@/lib/auth/rbac";
import { isStaticDemo } from "@/lib/env";
import { GAME_REGISTRY } from "@/lib/game-engine/registry";
import { LEVEL_THRESHOLDS } from "@/lib/gamification/levels";
import { Card, Badge } from "@/components/ui/DesignSystem";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default async function HomePage() {
  const auth = await getAuthContext();

  if (auth.configured && auth.profile) {
    redirect(getHomeRouteForRole(auth.profile.role));
  }

  return (
    <main className="relative min-h-screen bg-[#F5F5F5] dark:bg-[#09090B] p-2 sm:p-4 lg:p-5 text-[#111113] dark:text-zinc-100">
      <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[32px] bg-[#F5F5F5] dark:bg-[#111113]">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/70 dark:border-zinc-800 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111113] dark:bg-white text-sm font-extrabold text-white dark:text-[#111113] shadow-xs">
              CL
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight">Creative Lab™</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                by Valavan Academy
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {!auth.configured ? (
              <Link
                href="/student"
                className="inline-flex items-center gap-2 rounded-full bg-[#DCF966] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111113] hover:bg-[#CEF24E] transition-colors"
              >
                Open Student Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#111113] dark:bg-[#DCF966] px-5 py-2.5 text-sm font-bold text-white dark:text-[#11113] hover:opacity-90 transition-opacity"
              >
                Sign In <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </header>

        {/* Hero Section */}
        <section className="px-5 py-10 sm:px-8 sm:py-14 space-y-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E4FC82] px-4 py-1.5 text-xs font-bold text-[#111113]">
                <Sparkles className="h-3.5 w-3.5" /> Train Your Brain. Unlock Your Creativity.
              </div>
              <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl leading-[1.08]">
                Creative Intelligence Playground for{" "}
                <span className="text-[#F47A42]">Modern Thinkers.</span>
              </h1>
              <p className="max-w-2xl text-base text-zinc-600 dark:text-zinc-300 sm:text-lg">
                Don&apos;t teach creatives to use tools before teaching them how to observe, kern,
                contrast, critique, and imagine. Play {GAME_REGISTRY.length} precision design &amp; creativity
                games, with more on the way.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={!auth.configured ? "/student" : "/auth/login?redirect=/student"}
                  className="inline-flex items-center gap-2 rounded-full bg-[#111113] dark:bg-white px-6 py-3 text-sm font-bold text-white dark:text-[#111113] hover:opacity-90 transition-opacity"
                >
                  Open Student Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={
                    isStaticDemo()
                      ? "/student"
                      : "/lms/launch?name=Aarav&email=aarav@valavan.academy"
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-[#F47A42] px-6 py-3 text-sm font-bold text-white hover:bg-[#E56328] transition-colors"
                >
                  Launch via Zoho TrainerCentral LMS <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Tilted Coral Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[30px] bg-[#F47A42] p-6 text-white shadow-[0_14px_34px_rgba(244,122,66,0.28)] lg:rotate-1 hover:rotate-0 transition-transform">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white/90">
                  <span>Featured Craft Game</span>
                  <span className="rounded-full bg-[#DCF966] px-3 py-0.5 text-[#111113]">
                    +25 XP
                  </span>
                </div>
                <div className="mt-4 rounded-[24px] bg-white p-5 text-[#111113] shadow-sm">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                    KERN TYPE · OPTICAL PRECISION
                  </div>
                  <div className="mt-2 font-display text-4xl font-extrabold tracking-tight">
                    W <span className="text-[#F47A42]">A V</span> E
                  </div>
                  <p className="mt-2 text-xs text-zinc-600">
                    Shift inner letterforms until optical balance matches typographer precision.
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      href="/student/games/kern-master"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#DCF966] px-4 py-1.5 text-xs font-bold text-[#111113] hover:bg-[#CEF24E]"
                    >
                      Play Kern Master <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <span className="text-[11px] font-mono text-zinc-400">{GAME_REGISTRY.length} Games Live</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Designer Games Bento Grid */}
          <div className="rounded-[28px] bg-[#E4FC82] p-6 sm:p-8 text-[#111113]">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-zinc-700">
                  CREATIVE GAME LIBRARY
                </div>
                <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
                  {GAME_REGISTRY.length} Interactive Games for Designers &amp; Thinkers
                </h2>
              </div>
              <Link
                href="/student/games"
                className="inline-flex items-center gap-2 rounded-full bg-[#111113] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                Explore All {GAME_REGISTRY.length} Games <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {GAME_REGISTRY.map((g, i) => (
                <Link
                  key={g.slug}
                  href={`/student/games/${g.slug}`}
                  className="group flex flex-col justify-between rounded-[22px] bg-white p-4 text-[#111113] shadow-xs transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-extrabold text-[#F47A42]">
                        {String(i + 1).padStart(2, "0")}.
                      </span>
                      <span className="rounded-full bg-[#FCE4D4] px-2.5 py-0.5 text-[11px] font-bold text-[#111113]">
                        +{g.baseXp} XP
                      </span>
                    </div>
                    <div className="mt-2.5 font-display text-base font-bold group-hover:text-[#F47A42] transition-colors">
                      {g.title}
                    </div>
                    <p className="mt-1 text-xs text-zinc-600 line-clamp-2">{g.description}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[11px] font-semibold text-zinc-500">
                    <span className="capitalize">{g.category.replace("_", " ")}</span>
                    <span className="text-[#111113] font-bold group-hover:text-[#F47A42]">
                      Play →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Two Dedicated Dashboards */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111113] text-[#DCF966]">
                    <Gamepad2 className="h-5 w-5" />
                  </span>
                  <Badge tone="sky">Playful &amp; Game-First</Badge>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold">Student Dashboard</h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                  Daily missions, {GAME_REGISTRY.length} designer craft &amp; creativity games, streaks, leaderboards,
                  classroom QR check-ins, personal portfolio, and 6-axis creativity analytics.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href={!auth.configured ? "/student" : "/auth/login?redirect=/student"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#111113] dark:bg-[#DCF966] px-4 py-2.5 text-sm font-bold text-white dark:text-[#111113]"
                >
                  Open Student Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>

            <Card className="flex flex-col justify-between bg-[#FCE4D4] dark:bg-zinc-900 p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F47A42] text-white">
                    <Settings className="h-5 w-5" />
                  </span>
                  <Badge tone="neutral">Separate Admin Website (Port 3001)</Badge>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold">Admin Console &amp; Zoho LMS</h3>
                <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-400">
                  Academy admins manage batches, rubric reviews, classroom QR sessions, XP, AI
                  challenges, and Zoho TrainerCentral launch settings from the dedicated Admin Website.
                </p>
              </div>
              <div className="mt-6">
                <a
                  href={process.env.NEXT_PUBLIC_ADMIN_APP_URL ?? "http://localhost:3001/admin"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F47A42] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#E56328]"
                >
                  Open Admin Website (localhost:3001) <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </Card>
          </div>

          {/* 6 Mastery Levels Strip */}
          <Card className="p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <Flame className="h-5 w-5 text-[#F47A42]" /> Mastery Progression Ladder
              </h3>
              <span className="text-xs text-zinc-500">
                Shared progression for offline classroom &amp; online students
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {LEVEL_THRESHOLDS.map((lvl) => (
                <div
                  key={lvl.level}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[#F7F8FA] dark:bg-zinc-800/40 p-3 text-center"
                >
                  <div
                    className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${
                      lvl.level >= 5
                        ? "bg-[#F47A42] text-white"
                        : lvl.level >= 3
                          ? "bg-[#DCF966] text-[#111113]"
                          : "bg-[#111113] text-white"
                    }`}
                  >
                    {lvl.level}
                  </div>
                  <div className="text-sm font-bold">{lvl.name}</div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {lvl.maxXp !== null
                      ? `${lvl.minXp.toLocaleString()}–${lvl.maxXp.toLocaleString()} XP`
                      : `${lvl.minXp.toLocaleString()}+ XP`}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3 text-xs text-zinc-700 dark:text-zinc-300">
            <div className="flex items-center gap-2.5 rounded-2xl bg-white dark:bg-zinc-900 px-4 py-3 shadow-xs">
              <QrCode className="h-4 w-4 text-[#F47A42] shrink-0" />
              <span>HMAC-signed classroom QR codes bridge studio &amp; online XP</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white dark:bg-zinc-900 px-4 py-3 shadow-xs">
              <Compass className="h-4 w-4 text-[#111113] dark:text-[#DCF966] shrink-0" />
              <span>6-Axis Creativity Analytics with transparent rubric feedback</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white dark:bg-zinc-900 px-4 py-3 shadow-xs">
              <Layers className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                <ShieldCheck className="inline h-3.5 w-3.5 mr-1 text-emerald-600" />
                Supabase SQL migrations &amp; RLS ready whenever you connect backend
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
