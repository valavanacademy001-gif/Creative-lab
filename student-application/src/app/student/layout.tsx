import React from "react";
import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LMS_COOKIE_NAME, parseLmsCookie } from "@/lib/lms/session";
import { PREVIEW_STUDENT_PROFILE } from "@/lib/preview/ui-preview-data";
import { AppShell } from "@/components/layout/AppShell";
import { isStaticDemo } from "@/lib/env";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { configured, profile } = await requireRole(["student", "admin"]);
  // Static demo has no request cookies; reading them would force server rendering
  const lmsContext = isStaticDemo()
    ? null
    : parseLmsCookie((await cookies()).get(LMS_COOKIE_NAME)?.value);
  const lmsReturnUrl =
    lmsContext?.returnUrl ?? process.env.NEXT_PUBLIC_ZOHO_LMS_URL ?? null;

  if (!configured) {
    const activePreviewProfile = lmsContext
      ? {
          ...PREVIEW_STUDENT_PROFILE,
          display_name: lmsContext.displayName,
          full_name: lmsContext.displayName,
          email: lmsContext.email,
        }
      : PREVIEW_STUDENT_PROFILE;

    return (
      <AppShell
        role="student"
        profile={activePreviewProfile}
        xpBadge={{ xp: 1850, level: 3, streak: 7 }}
        lmsReturnUrl={lmsReturnUrl}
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
    <AppShell
      role="student"
      profile={profile}
      xpBadge={{ xp, level, streak }}
      lmsReturnUrl={lmsReturnUrl}
    >
      {children}
    </AppShell>
  );
}
