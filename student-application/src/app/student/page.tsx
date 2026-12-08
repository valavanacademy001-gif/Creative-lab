import Link from "next/link";
import {
  Clock,
  FolderCheck,
  Gamepad2,
  QrCode,
  Sparkles,
  Trophy,
} from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { calculateLevelProgress } from "@/lib/gamification/levels";
import { GAME_REGISTRY } from "@/lib/game-engine/registry";
import {
  PREVIEW_LEADERBOARD,
  PREVIEW_MISSIONS,
  PREVIEW_SKILLS,
  PREVIEW_STUDENT_PROFILE,
} from "@/lib/preview/ui-preview-data";
import {
  DashedActionCard,
  FeaturedCoralCard,
  LimeStatsCard,
  StatSquircleCard,
  WeeklyStackedChart,
} from "@/components/ui/BentoWidgets";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

export default async function StudentDashboardPage() {
  const auth = await getAuthContext();
  const isPreview = !auth.configured;

  if (auth.configured && !auth.profile) {
    return (
      <EmptyState
        title="Sign In Required"
        description="Please sign in with your Valavan Academy student account."
      />
    );
  }

  let totalXp = 1850;
  let streak = 7;
  let todaysMission = PREVIEW_MISSIONS[0];
  let skillsList = PREVIEW_SKILLS;
  let weeklyBoard = PREVIEW_LEADERBOARD;
  let activeStudentId = PREVIEW_STUDENT_PROFILE.id;

  if (!isPreview && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    activeStudentId = auth.profile.id;

    const [{ data: levelRow }, { data: streakRow }, { data: missions }, { data: skillScores }, { data: boardRows }] =
      await Promise.all([
        supabase.from("student_levels").select("*").eq("student_id", activeStudentId).maybeSingle(),
        supabase.from("student_streaks").select("*").eq("student_id", activeStudentId).maybeSingle(),
        supabase
          .from("missions")
          .select("*")
          .eq("is_published", true)
          .order("is_daily", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1),
        supabase.from("student_skill_scores").select("*").eq("student_id", activeStudentId),
        supabase.rpc("get_leaderboard", { p_period: "weekly", p_batch_id: null, p_limit: 50 }),
      ]);

    totalXp = levelRow?.total_xp ?? 0;
    streak = streakRow?.current_streak ?? 0;
    if (missions?.[0]) todaysMission = missions[0];
    if (skillScores && skillScores.length > 0) {
      skillsList = skillScores.map((s) => ({
        id: s.id,
        skill_name: s.skill_name,
        score: Number(s.score),
      }));
    }
    weeklyBoard = Array.isArray(boardRows) ? boardRows : [];
  }

  const progress = calculateLevelProgress(totalXp);
  const myWeeklyRank = weeklyBoard.find((r) => r.student_id === activeStudentId);

  const weeklyDays = [
    { day: "Mon", value: 40, pillLabel: "40xp", blocks: 3 },
    { day: "Tue", value: 65, pillLabel: "65xp", blocks: 4 },
    { day: "Wed", value: 120, pillLabel: "120xp", blocks: 5 },
    { day: "Thu", value: 25, pillLabel: "25xp", blocks: 2 },
    { day: "Fri", value: 80, pillLabel: "80xp", blocks: 3 },
    { day: "Sat", value: 45, pillLabel: "45xp", blocks: 2 },
    { day: "Sun", value: 20, pillLabel: "20xp", blocks: 1 },
  ];

  const featuredGames = GAME_REGISTRY.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Signature Bento Stat Squircle Cards */}
      <div className="grid gap-5 pt-2 sm:grid-cols-2 xl:grid-cols-4">
        <StatSquircleCard
          value={`${progress.totalXp.toLocaleString()} XP`}
          subtitle={`Level ${String(progress.level).padStart(2, "0")} · ${progress.name} (${progress.progressPercent}%)`}
          blobTone="lime"
          tilt="left"
          icon={<Clock className="h-4 w-4" />}
          href="/student/profile"
        />

        <StatSquircleCard
          value={`${GAME_REGISTRY.length} games`}
          subtitle={`🔥 ${streak}-Day creative streak active`}
          blobTone="peach"
          tilt="right"
          icon={<FolderCheck className="h-4 w-4" />}
          href="/student/games"
        />

        <DashedActionCard label="Play next design game" href="/student/games/kern-master" />

        <FeaturedCoralCard
          title="Today's Daily Mission"
          headline={todaysMission.title}
          tags={[`+${todaysMission.xp_reward} XP`, "Start Challenge"]}
          href="/student/missions"
        />
      </div>

      {/* Row 2 & 3: Main 8/4 Asymmetric Bento Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Columns */}
        <div className="space-y-6 lg:col-span-8">
          <WeeklyStackedChart
            title="Weekly Creative Activity & XP"
            days={weeklyDays}
            floatingTitle="Track creative time"
            floatingPills={["xp", "games"]}
          />

          {/* Designer Craft Games Table Card (Last notes style) */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <Gamepad2 className="h-5 w-5 text-[#F47A42]" /> Featured Designer Games
              </div>
              <Link
                href="/student/games"
                className="text-xs font-bold text-[#111113] dark:text-[#DCF966] hover:underline"
              >
                All {GAME_REGISTRY.length} Games →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-100 dark:border-zinc-800 text-[11px] uppercase text-zinc-400">
                  <tr>
                    <th className="pb-2.5 font-semibold">Game</th>
                    <th className="pb-2.5 font-semibold">Skill Focus</th>
                    <th className="pb-2.5 font-semibold">Reward</th>
                    <th className="pb-2.5 text-right font-semibold">Launch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {featuredGames.map((g) => (
                    <tr key={g.slug}>
                      <td className="py-3 font-bold">{g.title}</td>
                      <td className="py-3">
                        <Badge tone="neutral">{g.category.replace("_", " ")}</Badge>
                      </td>
                      <td className="py-3 font-bold text-[#F47A42]">+{g.baseXp} XP</td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/student/games/${g.slug}`}
                          className="inline-flex items-center rounded-full bg-[#111113] dark:bg-white px-3.5 py-1 text-xs font-bold text-white dark:text-[#111113] hover:bg-[#F47A42] hover:text-white transition-colors"
                        >
                          Play
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right 4 Columns */}
        <div className="space-y-6 lg:col-span-4">
          <LimeStatsCard
            title="Creativity skill progress"
            icon={<Sparkles className="h-5 w-5" />}
            items={skillsList.slice(0, 3).map((sk, idx) => ({
              label: sk.skill_name.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
              percent: Math.round(sk.score),
              active: idx === 1,
            }))}
            footerLabel="View 6-axis radar & portfolio"
            footerHref="/student/creativity"
          />

          {/* Peach Leaderboard & Classroom QR Card */}
          <div className="rounded-[28px] bg-[#FCE4D4] dark:bg-zinc-900 p-5 text-[#111113] dark:text-white shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#111113] text-[#F47A42]">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold">Leaderboard overview</div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    {myWeeklyRank ? `You are #${myWeeklyRank.rank_position} this week` : "Weekly Rankings"}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {weeklyBoard.slice(0, 3).map((entry) => (
                <div
                  key={entry.student_id}
                  className="flex items-center justify-between rounded-2xl bg-white/85 dark:bg-zinc-800 px-3.5 py-2 text-xs font-semibold"
                >
                  <span>
                    #{entry.rank_position} {entry.display_name}
                  </span>
                  <span className="font-bold text-[#F47A42]">
                    {Number(entry.period_xp).toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                href="/student/leaderboard"
                className="flex-1 rounded-full bg-[#111113] dark:bg-white py-2 text-center text-xs font-bold text-white dark:text-[#111113]"
              >
                Full Board
              </Link>
              <Link
                href="/student/qr"
                className="inline-flex items-center justify-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111113]"
              >
                <QrCode className="h-3.5 w-3.5" /> QR Join
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
