import { getAuthContext } from "@/lib/auth/rbac";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAIConfigured } from "@/lib/env";
import { AdminAiGeneratorClient } from "@/components/admin/AdminAiGeneratorClient";

export default async function AdminAiGeneratorPage() {
  const auth = await getAuthContext();
  let drafts: Array<{
    id: string;
    skill_category: string;
    difficulty: string;
    approval_status: string;
    generated_payload: Record<string, unknown>;
  }> = [
    {
      id: "ai-draft-1",
      skill_category: "imagination",
      difficulty: "intermediate",
      approval_status: "pending_approval",
      generated_payload: {
        title: "Everyday Object Superhero Origin",
        description:
          "Transform an ordinary kitchen utensil into a character with a superpower, weakness, and poster tagline.",
      },
    },
  ];

  if (auth.configured && auth.profile) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase
      .from("ai_generated_challenges")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    drafts = data ?? [];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">AI Challenge Generator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Generate structured creative briefs server-side with mandatory administrator approval.
        </p>
      </div>
      <AdminAiGeneratorClient aiConfigured={isAIConfigured()} drafts={drafts} />
    </div>
  );
}
