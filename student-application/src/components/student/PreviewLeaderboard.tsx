"use client";

import { useSearchParams } from "next/navigation";
import { PREVIEW_LEADERBOARD, PREVIEW_STUDENT_PROFILE } from "@/lib/preview/ui-preview-data";
import { LeaderboardBoard, parseLeaderboardTab } from "@/components/student/LeaderboardBoard";

/** Preview-data leaderboard; reads ?tab= in the browser so it also works as static HTML. */
export function PreviewLeaderboard() {
  const activeTab = parseLeaderboardTab(useSearchParams().get("tab"));

  const list =
    activeTab === "most_improved"
      ? [...PREVIEW_LEADERBOARD].sort((a, b) => b.improvement_delta - a.improvement_delta)
      : activeTab === "all_time"
        ? [...PREVIEW_LEADERBOARD].sort((a, b) => b.total_xp - a.total_xp)
        : PREVIEW_LEADERBOARD;

  return (
    <LeaderboardBoard
      activeTab={activeTab}
      list={list as unknown as Array<Record<string, unknown>>}
      myId={PREVIEW_STUDENT_PROFILE.id}
    />
  );
}
