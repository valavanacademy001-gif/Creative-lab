import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const settingsSchema = z.object({
  key: z.string().min(2).max(100),
  value: z.unknown(),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }
  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminSupabaseClient();
  if (!supabase || !adminClient) {
    return NextResponse.json({ error: "Server configuration incomplete." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid setting payload." }, { status: 400 });
  }

  const { error } = await adminClient.from("app_settings").upsert(
    {
      key: parsed.data.key,
      value: parsed.data.value,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await adminClient.from("audit_logs").insert({
    actor_id: user.id,
    action: "update_setting",
    target_table: "app_settings",
    details: { key: parsed.data.key },
  });

  return NextResponse.json({ ok: true });
}
