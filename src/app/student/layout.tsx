import React from "react";
import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_STUDENT_PROFILE } from "@/lib/preview/ui-preview-data";
import { AppShell } from "@/components/layout/AppShell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { configured, profile } = await requireRole(["student", "admin"]);

  if (!configured) {
    return (
      <AppShell
        role="student"
        profile={PREVIEW_STUDENT_PROFILE}
        xpBadge={{ xp: 1850, level: 3, streak: 7 }}
        previewMode
      >
        {children}
      </AppShell>
    );
  }

  const supabase = await createServerSupabaseClient();
  let xp = 0;
  let level = 1;
  let streak = 0;

  if (supabase && profile) {
    const [{ data: lvl }, { data: str }] = await Promise.all([
      supabase
        .from("student_levels")
        .select("total_xp, current_level")
        .eq("student_id", profile.id)
        .maybeSingle(),
      supabase
        .from("student_streaks")
        .select("current_streak")
        .eq("student_id", profile.id)
        .maybeSingle(),
    ]);
    xp = lvl?.total_xp ?? 0;
    level = lvl?.current_level ?? 1;
    streak = str?.current_streak ?? 0;
  }

  return (
    <AppShell role="student" profile={profile} xpBadge={{ xp, level, streak }}>
      {children}
    </AppShell>
  );
}
