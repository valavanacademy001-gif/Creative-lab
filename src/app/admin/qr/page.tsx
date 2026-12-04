import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PREVIEW_BATCHES, PREVIEW_MISSIONS } from "@/lib/preview/ui-preview-data";
import { EmptyState } from "@/components/ui/DesignSystem";
import { QrGeneratorClient } from "@/components/trainer/QrGeneratorClient";

export default async function AdminQrPage() {
  const auth = await getAuthContext();
  if (!auth.configured) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Classroom QR Session Generator</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Create time-limited, HMAC-signed QR codes for offline classroom activities.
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

  const [{ data: batches }, { data: missions }, { data: recentSessions }] = await Promise.all([
    supabase.from("batches").select("id, name, code").eq("is_active", true),
    supabase.from("missions").select("id, title").eq("is_published", true).limit(30),
    supabase
      .from("qr_activity_sessions")
      .select("id, title, session_code, expires_at, xp_reward")
      .order("created_at", { ascending: false })
      .limit(9),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Classroom QR Session Generator</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Create time-limited, HMAC-signed QR codes for offline classroom activities.
        </p>
      </div>
      {batches && batches.length > 0 ? (
        <QrGeneratorClient
          batches={batches}
          missions={missions ?? []}
          recentSessions={recentSessions ?? []}
        />
      ) : (
        <EmptyState
          title="No Active Batches"
          description="Create a batch first in Batch Management before generating a classroom QR session."
        />
      )}
    </div>
  );
}
