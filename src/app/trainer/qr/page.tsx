import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { EmptyState } from "@/components/ui/DesignSystem";
import { QrGeneratorClient } from "@/components/trainer/QrGeneratorClient";

export default async function TrainerQrPage() {
  const auth = await getAuthContext();
  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Classroom QR Session Generator</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create time-limited, HMAC-signed QR codes for offline classroom activities and group
            challenges.
          </p>
        </div>
        <QrGeneratorClient
          batches={PREVIEW_BATCHES}
          missions={PREVIEW_MISSIONS.map((m) => ({ id: m.id, title: m.title }))}
          recentSessions={[]}
          previewMode
        />
      </div>
    );
  }

  if (!auth.profile) return null;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const isAdmin = auth.profile.role === "admin";
  const [{ data: batches }, { data: missions }, { data: recentSessions }] = await Promise.all([
    isAdmin
      ? supabase.from("batches").select("id, name, code").eq("is_active", true)
      : supabase
          .from("trainer_assignments")
          .select("batches(id, name, code)")
          .eq("trainer_id", auth.profile.id),
    supabase.from("missions").select("id, title").eq("is_published", true).limit(30),
    supabase
      .from("qr_activity_sessions")
      .select("id, title, session_code, expires_at, xp_reward")
      .order("created_at", { ascending: false })
      .limit(9),
  ]);

  const batchList = (batches ?? [])
    .map((b: Record<string, unknown>) =>
      b.batches ? (Array.isArray(b.batches) ? b.batches[0] : b.batches) : b
    )
    .filter(Boolean) as Array<{ id: string; name: string; code: string }>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Classroom QR Session Generator</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Create time-limited, HMAC-signed QR codes for offline classroom activities and group
          challenges.
        </p>
      </div>
      {batchList.length > 0 ? (
        <QrGeneratorClient
          batches={batchList}
          missions={missions ?? []}
          recentSessions={recentSessions ?? []}
        />
      ) : (
        <EmptyState
          title="No Batches Assigned"
          description="Ask an administrator to create a batch and assign you as trainer before generating QR sessions."
        />
      )}
    </div>
  );
}
