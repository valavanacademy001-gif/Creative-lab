import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const adjustXpSchema = z.object({
  studentId: z.string().uuid(),
  amount: z.number().int().min(-1000).max(2000).refine((v) => v !== 0),
  description: z.string().min(3).max(240),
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
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adjustXpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid XP adjustment payload." }, { status: 400 });
  }

  const { studentId, amount, description } = parsed.data;
  const { data, error } = await adminClient.rpc("award_xp", {
    p_student_id: studentId,
    p_amount: amount,
    p_source_type: "admin_adjustment",
    p_source_id: null,
    p_description: description,
    p_idempotency_key: `admin_adj:${user.id}:${Date.now()}:${studentId}`,
    p_awarded_by: user.id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await adminClient.from("audit_logs").insert({
    actor_id: user.id,
    action: "admin_xp_adjustment",
    target_table: "xp_transactions",
    target_id: studentId,
    details: { amount, description },
  });

  return NextResponse.json({ result: data });
}
