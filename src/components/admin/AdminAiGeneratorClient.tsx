"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Wand2, CheckCircle2, XCircle } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

interface DraftItem {
  id: string;
  skill_category: string;
  difficulty: string;
  approval_status: string;
  generated_payload: Record<string, unknown>;
}

export function AdminAiGeneratorClient({
  aiConfigured,
  drafts,
}: {
  aiConfigured: boolean;
  drafts: DraftItem[];
}) {
  const router = useRouter();
  const [skillCategory, setSkillCategory] = useState("observation");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [studentLevel, setStudentLevel] = useState(2);
  const [activityType, setActivityType] = useState("Visual Observation Challenge");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [learningOutcome, setLearningOutcome] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/ai/generate-challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillCategory,
          difficulty,
          studentLevel,
          activityType,
          durationMinutes,
          learningOutcome,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Failed to generate AI challenge." });
        return;
      }
      setMsg({
        tone: "success",
        text: "Draft generated! Review and approve below before students can see it.",
      });
      setLearningOutcome("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDecision(aiChallengeId: string, decision: "approved" | "rejected") {
    const res = await fetch("/api/ai/generate-challenge", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiChallengeId, decision }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {!aiConfigured && (
        <AlertBanner
          tone="info"
          title="AI_PROVIDER_API_KEY Required"
          message="Set AI_PROVIDER_API_KEY in server environment variables to enable live LLM challenge drafting. All drafts require explicit Admin approval before publishing."
        />
      )}

      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold">Generate Draft Challenge via Server LLM</h2>
        <form onSubmit={handleGenerate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={skillCategory}
            onChange={(e) => setSkillCategory(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="observation">Observation</option>
            <option value="imagination">Imagination</option>
            <option value="visual_thinking">Visual Thinking</option>
            <option value="problem_solving">Problem Solving</option>
            <option value="originality">Originality</option>
            <option value="creative_confidence">Creative Confidence</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <input
            type="number"
            min={1}
            max={6}
            value={studentLevel}
            onChange={(e) => setStudentLevel(Number(e.target.value))}
            placeholder="Student Level (1-6)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            placeholder="Activity Type"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={5}
            max={120}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            placeholder="Duration (mins)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={5}
            value={learningOutcome}
            onChange={(e) => setLearningOutcome(e.target.value)}
            placeholder="Target Learning Outcome"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={loading} disabled={!aiConfigured}>
              <Wand2 className="h-4 w-4" /> Generate Draft for Admin Review
            </Button>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold">Approval Queue</h2>
        {drafts.map((d) => (
          <Card key={d.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold">
                {String(d.generated_payload.title ?? "AI Draft Challenge")}
              </div>
              <Badge
                tone={
                  d.approval_status === "published"
                    ? "emerald"
                    : d.approval_status === "rejected"
                      ? "rose"
                      : "amber"
                }
              >
                {d.approval_status}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {String(d.generated_payload.description ?? "")}
            </p>
            {d.approval_status === "pending_approval" && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleDecision(d.id, "approved")}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleDecision(d.id, "rejected")}
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
