import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { scoreGameAttemptServerSide } from "@/lib/game-engine/scoring";
import { calculateLevelProgress } from "@/lib/gamification/levels";

const previewScoreSchema = z.object({
  gameSlug: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  baseXp: z.number().int().min(5).max(500).default(20),
  payload: z.record(z.unknown()),
});

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Use /api/games/submit when Supabase is configured." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = previewScoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preview game payload." }, { status: 400 });
  }

  const verified = scoreGameAttemptServerSide(
    parsed.data.gameSlug,
    parsed.data.difficulty,
    parsed.data.baseXp,
    parsed.data.payload
  );
  const previewLevel = calculateLevelProgress(1850 + verified.xpAwarded);

  return NextResponse.json({
    score: verified.score,
    maxScore: verified.maxScore,
    xpAwarded: verified.xpAwarded,
    feedback: `${verified.feedback} (UI Preview Mode — connect Supabase to persist XP)`,
    newTotalXp: previewLevel.totalXp,
    newLevel: previewLevel.level,
    newLevelName: previewLevel.name,
  });
}
