import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const createSessionSchema = z.object({
  gameSlug: z.string().min(1),
  gameId: z.string().uuid().nullable().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase credentials are not configured." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session payload." }, { status: 400 });
  }

  let gameId = parsed.data.gameId ?? null;
  if (!gameId) {
    const { data: game } = await supabase
      .from("games")
      .select("id, is_enabled")
      .eq("slug", parsed.data.gameSlug)
      .single();

    if (!game) {
      return NextResponse.json({ error: "Game not found in database." }, { status: 404 });
    }
    if (!game.is_enabled) {
      return NextResponse.json({ error: "This game is currently disabled." }, { status: 403 });
    }
    gameId = game.id;
  }

  const { data: session, error } = await supabase
    .from("game_sessions")
    .insert({
      student_id: user.id,
      game_id: gameId,
      difficulty: parsed.data.difficulty,
      lifecycle_state: "in_progress",
    })
    .select("id")
    .single();

  if (error || !session) {
    return NextResponse.json({ error: error?.message || "Failed to create session." }, { status: 500 });
  }

  return NextResponse.json({ sessionId: session.id, gameId });
}
