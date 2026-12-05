"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { DEFAULT_ASSESSMENT_RUBRIC } from "@/lib/gamification/levels";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

interface SubmissionRow {
  id: string;
  studentName: string;
  missionTitle: string;
  missionXp: number;
  submissionType: string;
  textResponse: string;
  status: string;
  submittedAt: string;
}

export function SubmissionReviewClient({
  submissions,
  previewMode = false,
}: {
  submissions: SubmissionRow[];
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<SubmissionRow[]>(submissions);
  const [selectedId, setSelectedId] = useState<string | null>(submissions[0]?.id ?? null);
  const [scores, setScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(DEFAULT_ASSESSMENT_RUBRIC.map((r) => [r.criterion, Math.round(r.max * 0.8)]))
  );
  const [feedback, setFeedback] = useState("");
  const [xpAward, setXpAward] = useState<number>(submissions[0]?.missionXp ?? 100);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const active = rows.find((s) => s.id === selectedId) ?? null;
  const totalRubric = DEFAULT_ASSESSMENT_RUBRIC.reduce(
    (sum, r) => sum + (scores[r.criterion] ?? 0),
    0
  );

  async function submitDecision(decision: "approved" | "resubmission_requested" | "rejected") {
    if (!active) return;
    setLoading(true);
    setMsg(null);

    if (previewMode) {
      const awarded = decision === "approved" ? xpAward : 0;
      setRows((prev) =>
        prev.map((r) => (r.id === active.id ? { ...r, status: decision } : r))
      );
      setMsg({
        tone: "success",
        text: `Preview evaluation saved (${decision}, ${totalRubric}/100, +${awarded} XP).`,
      });
      setFeedback("");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/submissions/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: active.id,
          decision,
          feedback: feedback || `Reviewed (${decision.replace("_", " ")})`,
          rubricScores: scores,
          xpAward: decision === "approved" ? xpAward : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Failed to submit review." });
        return;
      }
      setMsg({
        tone: "success",
        text: `Evaluation saved (${data.decision}, ${data.totalScore}/100, +${data.xpAwarded} XP).`,
      });
      setFeedback("");
      router.refresh();
    } catch {
      setMsg({ tone: "error", text: "Network error submitting review." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Submission Queue */}
        <Card className="space-y-2 p-4">
          <h2 className="text-sm font-bold uppercase text-slate-500">
            Submission Queue ({rows.length})
          </h2>
          <div className="space-y-2">
            {rows.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedId(s.id);
                  setXpAward(s.missionXp);
                }}
                className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  selectedId === s.id
                    ? "border-[#F47A42] bg-[#FCE4D4]/60 dark:bg-zinc-800"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{s.studentName}</span>
                  <Badge tone={s.status === "approved" ? "emerald" : "amber"}>{s.status}</Badge>
                </div>
                <div className="mt-1 truncate text-xs text-slate-500">{s.missionTitle}</div>
              </button>
            ))}
          </div>
        </Card>

        {/* Rubric Evaluator */}
        <Card className="lg:col-span-2 p-6">
          {active ? (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold">{active.missionTitle}</h2>
                  <Badge tone="sky">{active.submissionType}</Badge>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Student: <strong>{active.studentName}</strong> · Submitted{" "}
                  {new Date(active.submittedAt).toLocaleString()}
                </div>
                <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm whitespace-pre-wrap">
                  {active.textResponse || "(File/classroom submission attached)"}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    100-Mark Creative Assessment Rubric
                  </span>
                  <Badge tone="indigo">Total: {totalRubric} / 100</Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {DEFAULT_ASSESSMENT_RUBRIC.map((item) => (
                    <div
                      key={item.criterion}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{item.criterion}</span>
                        <span>
                          {scores[item.criterion]} / {item.max}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={item.max}
                        value={scores[item.criterion]}
                        onChange={(e) =>
                          setScores((prev) => ({
                            ...prev,
                            [item.criterion]: Number(e.target.value),
                          }))
                        }
                        className="mt-2 w-full accent-[#F47A42]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                    Constructive Trainer Feedback
                  </label>
                  <textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Highlight creative strengths and next steps..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                    Approved XP Award
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={xpAward}
                    onChange={(e) => setXpAward(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 font-bold text-[#F47A42]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  loading={loading}
                  onClick={() => submitDecision("approved")}
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve & Award XP
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  loading={loading}
                  onClick={() => submitDecision("resubmission_requested")}
                >
                  <RotateCcw className="h-4 w-4" /> Request Resubmission
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  loading={loading}
                  onClick={() => submitDecision("rejected")}
                >
                  <XCircle className="h-4 w-4" /> Reject
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a submission from the queue to evaluate.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
