import Link from "next/link";
import {
  BarChart3,
  ClipboardCheck,
  FolderCheck,
  QrCode,
  Users,
} from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  PREVIEW_BATCHES,
  PREVIEW_LEADERBOARD,
  PREVIEW_SUBMISSIONS,
} from "@/lib/preview/ui-preview-data";
import {
  DashedActionCard,
  FeaturedCoralCard,
  LimeStatsCard,
  StatSquircleCard,
  WeeklyStackedChart,
} from "@/components/ui/BentoWidgets";
import { Badge, Card } from "@/components/ui/DesignSystem";

export default async function AdminOverviewPage() {
  const auth = await getAuthContext();

  let totalStudents = 128;
  let onlineCount = 74;
  let offlineCount = 54;
  let activitiesCompleted = 1420;
  let pendingEvals = PREVIEW_SUBMISSIONS.length;
  let recentSubs = PREVIEW_SUBMISSIONS.map((s) => ({
    id: s.id,
    studentName: s.studentName,
    missionTitle: s.missionTitle,
    status: s.status,
    type: s.submissionType,
  }));
  let topStudents = PREVIEW_LEADERBOARD.slice(0, 3);

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [
      { data: studentProfiles },
      { count: gameCompletions },
      { count: approvedMissions },
      { count: pendingCount },
      { data: dbSubs },
      { data: weeklyBoard },
    ] = await Promise.all([
      supabase.from("profiles").select("status, student_mode").eq("role", "student"),
      supabase.from("game_attempts").select("id", { count: "exact", head: true }),
      supabase
        .from("mission_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved"),
      supabase
        .from("mission_submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"]),
      supabase
        .from("mission_submissions")
        .select("id, submission_type, status, profiles(display_name), missions(title)")
        .order("submitted_at", { ascending: false })
        .limit(5),
      supabase.rpc("get_leaderboard", { p_period: "weekly", p_batch_id: null, p_limit: 3 }),
    ]);

    const students = studentProfiles ?? [];
    totalStudents = students.length;
    onlineCount = students.filter((s) => s.student_mode === "online").length;
    offlineCount = students.filter((s) => s.student_mode === "offline").length;
    activitiesCompleted = (gameCompletions ?? 0) + (approvedMissions ?? 0);
    pendingEvals = pendingCount ?? 0;
    recentSubs = (dbSubs ?? []).map((r) => {
      const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      const m = Array.isArray(r.missions) ? r.missions[0] : r.missions;
      return {
        id: r.id,
        studentName: p?.display_name ?? "Student",
        missionTitle: m?.title ?? "Creative Mission",
        status: r.status,
        type: r.submission_type,
      };
    });
    if (Array.isArray(weeklyBoard) && weeklyBoard.length > 0) {
      topStudents = weeklyBoard;
    }
  }

  const academyWeeklyDays = [
    { day: "Mon", value: 42, pillLabel: "42", blocks: 3 },
    { day: "Tue", value: 68, pillLabel: "68", blocks: 4 },
    { day: "Wed", value: 94, pillLabel: "94", blocks: 5 },
    { day: "Thu", value: 51, pillLabel: "51", blocks: 3 },
    { day: "Fri", value: 77, pillLabel: "77", blocks: 4 },
    { day: "Sat", value: 38, pillLabel: "38", blocks: 2 },
    { day: "Sun", value: 24, pillLabel: "24", blocks: 1 },
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Signature Bento Stat Cards */}
      <div className="grid gap-5 pt-2 sm:grid-cols-2 xl:grid-cols-4">
        <StatSquircleCard
          value={`${totalStudents} students`}
          subtitle={`${onlineCount} online · ${offlineCount} offline`}
          blobTone="lime"
          tilt="left"
          icon={<Users className="h-4 w-4" />}
          href="/admin/students"
        />

        <StatSquircleCard
          value={`${activitiesCompleted.toLocaleString()} tasks`}
          subtitle="Verified games & missions completed"
          blobTone="peach"
          tilt="right"
          icon={<FolderCheck className="h-4 w-4" />}
          href="/admin/analytics"
        />

        <DashedActionCard label="Create new challenge" href="/admin/challenges" />

        <FeaturedCoralCard
          title="Evaluation Queue"
          headline={`${pendingEvals} pending`}
          tags={["100-Mark Rubric", "Review Now"]}
          href="/admin/reviews"
        />
      </div>

      {/* Row 2 & 3: Main 8/4 Asymmetric Bento Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 8 Columns */}
        <div className="space-y-6 lg:col-span-8">
          <WeeklyStackedChart
            title="Weekly Academy Submissions & Game Sessions"
            days={academyWeeklyDays}
            floatingTitle="Track cohort pulse"
            floatingPills={["tasks", "qr"]}
          />

          {/* Recent Submissions Table Card */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <ClipboardCheck className="h-5 w-5 text-[#F47A42]" /> Latest Student Submissions
              </div>
              <Link
                href="/admin/reviews"
                className="text-xs font-bold text-[#111113] dark:text-[#DCF966] hover:underline"
              >
                Open Review Queue →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-100 dark:border-zinc-800 text-[11px] uppercase text-zinc-400">
                  <tr>
                    <th className="pb-2.5 font-semibold">Student</th>
                    <th className="pb-2.5 font-semibold">Challenge</th>
                    <th className="pb-2.5 font-semibold">Channel</th>
                    <th className="pb-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {recentSubs.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 font-bold">{s.studentName}</td>
                      <td className="py-3 text-zinc-600 dark:text-zinc-300">{s.missionTitle}</td>
                      <td className="py-3">
                        <Badge tone="neutral">{s.type}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Badge tone={s.status === "approved" ? "emerald" : "amber"}>
                          {s.status}
                        </Badge>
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
            title="Cohort completion statistics"
            icon={<BarChart3 className="h-5 w-5" />}
            items={[
              { label: PREVIEW_BATCHES[0].name.slice(0, 18), percent: 84, active: true },
              { label: PREVIEW_BATCHES[1].name.slice(0, 18), percent: 72 },
              { label: PREVIEW_BATCHES[2].name.slice(0, 18), percent: 65 },
            ]}
            footerLabel="View batch analytics"
            footerHref="/admin/batches"
          />

          <div className="rounded-[28px] bg-[#FCE4D4] dark:bg-zinc-900 p-5 text-[#111113] dark:text-white shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#111113] text-[#F47A42]">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-base font-bold">Classroom QR &amp; Leaders</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  Host offline activities &amp; monitor top XP
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {topStudents.map((st, i) => (
                <div
                  key={String(st.student_id)}
                  className="flex items-center justify-between rounded-2xl bg-white/85 dark:bg-zinc-800 px-3.5 py-2 text-xs font-semibold"
                >
                  <span>
                    #{i + 1} {String(st.display_name)}
                  </span>
                  <span className="font-bold text-[#F47A42]">
                    {Number(st.period_xp ?? st.total_xp ?? 0).toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <Link
                href="/admin/qr"
                className="flex-1 rounded-full bg-[#111113] dark:bg-white py-2 text-center text-xs font-bold text-white dark:text-[#111113]"
              >
                Launch QR Session
              </Link>
              <Link
                href="/admin/xp"
                className="rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111113]"
              >
                XP Ledger
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
