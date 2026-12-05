import { Suspense } from "react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LeaderboardBoard, parseLeaderboardTab } from "@/components/student/LeaderboardBoard";
import { PreviewLeaderboard } from "@/components/student/PreviewLeaderboard";

export default async function StudentLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const auth = await getAuthContext();

  // Preview / static demo: sample data, tab handled in the browser
  if (!auth.configured) {
    return (
      <Suspense fallback={null}>
        <PreviewLeaderboard />
      </Suspense>
    );
  }

  const activeTab = parseLeaderboardTab((await searchParams).tab);
  if (!auth.profile) {
    return <LeaderboardBoard activeTab={activeTab} list={[]} myId="" />;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: rows } =
    activeTab === "most_improved"
      ? await supabase.rpc("get_most_improved_leaderboard", { p_batch_id: null, p_limit: 50 })
      : await supabase.rpc("get_leaderboard", {
          p_period: activeTab,
          p_batch_id: null,
          p_limit: 50,
        });

  return (
    <LeaderboardBoard
      activeTab={activeTab}
      list={Array.isArray(rows) ? rows : []}
      myId={auth.profile.id}
    />
  );
}
