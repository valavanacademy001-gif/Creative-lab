import { BarChart3, Shield } from "lucide-react";
import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_SKILLS } from "@/lib/preview/ui-preview-data";
import { Card, ProgressBar } from "@/components/ui/DesignSystem";

export default async function AdminAnalyticsPage() {
  const auth = await getAuthContext();
  let skillAverages = PREVIEW_SKILLS.map((s) => ({ skill: s.skill_name, avg: s.score }));
  let auditLogs: Array<{ id: string; action: string; target_table: string; created_at: string }> = [
    { id: "aud-1", action: "create_batch", target_table: "batches", created_at: "2026-12-02T10:00:00Z" },
    { id: "aud-2", action: "create_user", target_table: "profiles", created_at: "2026-12-01T15:30:00Z" },
  ];

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;

    const [{ data: skillRows }, { data: dbLogs }] = await Promise.all([
      supabase.from("student_skill_scores").select("skill_name, score"),
      supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(20),
    ]);

    const agg = new Map<string, { sum: number; count: number }>();
    for (const r of skillRows ?? []) {
      const cur = agg.get(r.skill_name) ?? { sum: 0, count: 0 };
      cur.sum += Number(r.score);
      cur.count += 1;
      agg.set(r.skill_name, cur);
    }

    skillAverages = Array.from(agg.entries()).map(([skill, v]) => ({
      skill,
      avg: Math.round(v.sum / v.count),
    }));
    auditLogs = dbLogs ?? [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="h-6 w-6 text-[#F47A42]" /> Academy Analytics & Audit Logs
      </h1>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold">Academy-Wide Skill Averages</h2>
        {skillAverages.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {skillAverages.map((item) => (
              <ProgressBar
                key={item.skill}
                value={item.avg}
                label={item.skill.replace("_", " ").toUpperCase()}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No skill assessments recorded yet.</p>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-lg font-bold flex items-center gap-2">
          <Shield className="h-5 w-5 text-slate-500" /> Administrative Audit Trail
        </h2>
        {auditLogs.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span className="font-mono font-semibold">{log.action}</span>
                <span className="text-slate-500">{log.target_table}</span>
                <span className="text-slate-400">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No administrative audit events logged yet.</p>
        )}
      </Card>
    </div>
  );
}
