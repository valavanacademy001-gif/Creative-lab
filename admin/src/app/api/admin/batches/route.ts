import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const createBatchSchema = z.object({
  name: z.string().min(2).max(120),
  code: z.string().min(2).max(40),
  description: z.string().max(500).default(""),
  mode: z.enum(["offline", "online", "hybrid"]).default("hybrid"),
  scheduleText: z.string().max(200).optional(),
  trainerId: z.string().uuid().optional().or(z.literal("")),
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
  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid batch details." }, { status: 400 });
  }

  const { name, code, description, mode, scheduleText, trainerId } = parsed.data;
  const { data: batch, error } = await adminClient
    .from("batches")
    .insert({
      name,
      code: code.toUpperCase(),
      description,
      mode,
      schedule: scheduleText ? { summary: scheduleText } : {},
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !batch) {
    return NextResponse.json({ error: error?.message || "Failed to create batch." }, { status: 500 });
  }

  if (trainerId) {
    await adminClient.from("trainer_assignments").upsert(
      { batch_id: batch.id, trainer_id: trainerId, assigned_by: user.id },
      { onConflict: "batch_id,trainer_id" }
    );
  }

  await adminClient.from("audit_logs").insert({
    actor_id: user.id,
    action: "create_batch",
    target_table: "batches",
    target_id: batch.id,
    details: { name, code, mode },
  });

  return NextResponse.json({ batchId: batch.id });
}
