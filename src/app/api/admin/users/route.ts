import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).max(120),
  displayName: z.string().min(2).max(60),
  role: z.enum(["student", "trainer", "admin"]),
  studentMode: z.enum(["offline", "online", "hybrid"]).default("online"),
  batchId: z.string().uuid().optional().or(z.literal("")),
});

const patchUserSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["active", "suspended", "archived"]).optional(),
  studentMode: z.enum(["offline", "online", "hybrid"]).optional(),
  batchId: z.string().uuid().optional(),
});

async function requireAdmin() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Supabase not configured." }, { status: 503 }) };
  }
  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminSupabaseClient();
  if (!supabase || !adminClient) {
    return { error: NextResponse.json({ error: "Server configuration incomplete." }, { status: 503 }) };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const { data: profile } = await adminClient
    .from("profiles")
    .select("id, role, status")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "admin" || profile.status !== "active") {
    return { error: NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 }) };
  }
  return { adminClient, actorId: user.id };
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const { adminClient, actorId } = auth;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user creation payload." }, { status: 400 });
  }

  const { email, password, fullName, displayName, role, studentMode, batchId } = parsed.data;

  const { data: createdAuth, error: authErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authErr || !createdAuth.user) {
    return NextResponse.json({ error: authErr?.message || "Failed to create auth user." }, { status: 400 });
  }

  const userId = createdAuth.user.id;
  const { data: roleRow } = await adminClient
    .from("roles")
    .select("id")
    .eq("name", role)
    .maybeSingle();

  const { error: profileErr } = await adminClient.from("profiles").insert({
    id: userId,
    role_id: roleRow?.id ?? null,
    role,
    full_name: fullName,
    display_name: displayName,
    email,
    student_mode: studentMode,
    status: "active",
  });

  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 });
  }

  if (role === "student") {
    await adminClient.from("student_levels").insert({
      student_id: userId,
      total_xp: 0,
      current_level: 1,
      level_name: "Observer",
    });
    await adminClient.from("student_streaks").insert({
      student_id: userId,
      current_streak: 0,
      longest_streak: 0,
    });
    if (batchId) {
      await adminClient.from("batch_members").insert({
        batch_id: batchId,
        student_id: userId,
      });
    }
  } else if (role === "trainer" && batchId) {
    await adminClient.from("trainer_assignments").insert({
      batch_id: batchId,
      trainer_id: userId,
      assigned_by: actorId,
    });
  }

  await adminClient.from("audit_logs").insert({
    actor_id: actorId,
    action: "create_user",
    target_table: "profiles",
    target_id: userId,
    details: { role, email, studentMode },
  });

  return NextResponse.json({ userId, email, role });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const { adminClient, actorId } = auth;

  const body = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { userId, status, studentMode, batchId } = parsed.data;
  const updates: Record<string, unknown> = {};
  if (status) updates.status = status;
  if (studentMode) updates.student_mode = studentMode;

  if (Object.keys(updates).length > 0) {
    const { error } = await adminClient.from("profiles").update(updates).eq("id", userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (batchId) {
    await adminClient.from("batch_members").upsert(
      { batch_id: batchId, student_id: userId, is_active: true },
      { onConflict: "batch_id,student_id" }
    );
  }

  await adminClient.from("audit_logs").insert({
    actor_id: actorId,
    action: "update_user",
    target_table: "profiles",
    target_id: userId,
    details: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
