import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMissingEnvReport } from "@/lib/env";
import { Card } from "@/components/ui/DesignSystem";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

const PREVIEW_SETTINGS = [
  {
    key: "public_registration_enabled",
    value: false,
    description: "Controls whether public self-registration is enabled (MVP defaults to academy-controlled)",
  },
  {
    key: "ai_creative_buddy_enabled",
    value: true,
    description: "Toggles optional AI Creative Buddy for students",
  },
  {
    key: "ai_rate_limit_per_hour",
    value: 15,
    description: "Max AI Buddy prompts per student per hour",
  },
];

export default async function AdminSettingsPage() {
  const auth = await getAuthContext();
  let settings = PREVIEW_SETTINGS;

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase.from("app_settings").select("*").order("key");
    settings = data ?? [];
  }

  const envReport = getMissingEnvReport();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Platform Settings & Environment Health</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Control registration policy, AI Creative Buddy availability, and verify server secrets.
        </p>
      </div>

      <AdminSettingsClient settings={settings} />

      <Card className="space-y-3">
        <h2 className="font-display text-base font-bold">Server Environment Diagnostics</h2>
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {Object.entries(envReport).map(([k, ok]) => (
            <div
              key={k}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2"
            >
              <span className="font-mono">{k}</span>
              <span className={ok ? "font-semibold text-emerald-600" : "font-semibold text-[#F47A42]"}>
                {ok ? "Configured" : "Not Set"}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
