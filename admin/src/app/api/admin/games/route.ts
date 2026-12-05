import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const createGameSchema = z.object({
  slug: z.string().min(2).max(60),
  title: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
  category: z.string().min(2),
  instructions: z.string().min(5),
  baseXp: z.number().int().min(5).max(500).default(20),
  estimatedMinutes: z.number().int().min(1).max(120).default(5),
});

const patchGameSchema = z.object({
  gameId: z.string().uuid(),
  isEnabled: z.boolean().optional(),
  baseXp: z.number().int().min(5).max(500).optional(),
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
  const parsed = createGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid game configuration." }, { status: 400 });
  }

  const { slug, title, description, category, instructions, baseXp, estimatedMinutes } = parsed.data;
  const { data: game, error } = await adminClient
    .from("games")
    .insert({
      slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      title,
      description,
      category,
      template_type: "custom_activity",
      skill_mapping: ["imagination"],
      instructions,
      base_xp: baseXp,
      estimated_minutes: estimatedMinutes,
      evaluation_mode: "auto",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !game) {
    return NextResponse.json({ error: error?.message || "Failed to create game." }, { status: 500 });
  }

  return NextResponse.json({ gameId: game.id });
}

export async function PATCH(request: Request) {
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
  const parsed = patchGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid game update." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.isEnabled !== undefined) updates.is_enabled = parsed.data.isEnabled;
  if (parsed.data.baseXp !== undefined) updates.base_xp = parsed.data.baseXp;

  const { error } = await adminClient.from("games").update(updates).eq("id", parsed.data.gameId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
