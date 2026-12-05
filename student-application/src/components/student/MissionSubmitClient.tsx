"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, CheckCircle2, Send, Lock, Globe, Plus } from "lucide-react";
import { AlertBanner, Badge, Button, Card, ProgressBar } from "@/components/ui/DesignSystem";

interface MissionItem {
  id: string;
  title: string;
  description: string;
  instructions: string;
  category: string;
  difficulty: string;
  estimated_minutes: number;
  xp_reward: number;
  submission_format: string;
  is_daily: boolean;
  existingStatus?: string | null;
  existingFeedback?: string | null;
}

export function MissionSubmitClient({
  missions,
  previewMode = false,
}: {
  missions: MissionItem[];
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [missionItems, setMissionItems] = useState<MissionItem[]>(missions);
  const [activeMission, setActiveMission] = useState<MissionItem | null>(null);
  const [textResponse, setTextResponse] = useState("");
  const [ideaDraft, setIdeaDraft] = useState("");
  const [ideasList, setIdeasList] = useState<string[]>([]);
  const [uploadedPaths, setUploadedPaths] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const isBrainstormMission =
    activeMission?.title.toLowerCase().includes("30 uses") ?? false;

  function addIdea() {
    const trimmed = ideaDraft.trim();
    if (!trimmed) return;
    const next = [...ideasList, trimmed];
    setIdeasList(next);
    setIdeaDraft("");
    setTextResponse(next.map((item, i) => `${i + 1}. ${item}`).join("\n"));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedbackMsg(null);
    if (previewMode) {
      setUploadedPaths((prev) => [...prev, `preview/${file.name}`]);
      setFeedbackMsg({ tone: "success", text: `Attached ${file.name} (Preview Mode)` });
      setUploading(false);
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ tone: "error", text: data.error || "Upload failed." });
        return;
      }
      setUploadedPaths((prev) => [...prev, data.path]);
      setFeedbackMsg({ tone: "success", text: `Uploaded ${data.fileName}` });
    } catch {
      setFeedbackMsg({ tone: "error", text: "Network error during upload." });
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMission) return;
    setSubmitting(true);
    setFeedbackMsg(null);

    if (previewMode) {
      setMissionItems((prev) =>
        prev.map((m) =>
          m.id === activeMission.id ? { ...m, existingStatus: "submitted" } : m
        )
      );
      setFeedbackMsg({
        tone: "success",
        text: `"${activeMission.title}" submitted in UI Preview! Admin review will award +${activeMission.xp_reward} XP once connected to Supabase.`,
      });
      setActiveMission(null);
      setTextResponse("");
      setIdeasList([]);
      setUploadedPaths([]);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/missions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          missionId: activeMission.id,
          submissionType: "online",
          textResponse,
          fileUrls: uploadedPaths,
          isPublicInPortfolio: isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ tone: "error", text: data.error || "Could not submit mission." });
        return;
      }
      setFeedbackMsg({
        tone: "success",
        text: "Mission submitted! Admin review will award verified XP.",
      });
      setActiveMission(null);
      setTextResponse("");
      setIdeasList([]);
      setUploadedPaths([]);
      router.refresh();
    } catch {
      setFeedbackMsg({ tone: "error", text: "Network error while submitting mission." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedbackMsg && <AlertBanner tone={feedbackMsg.tone} message={feedbackMsg.text} />}

      {activeMission && (
        <Card className="border-[#F47A42] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="indigo">{activeMission.category.replace("_", " ")}</Badge>
              <h2 className="mt-2 font-display text-xl font-bold">{activeMission.title}</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveMission(null)}>
              Cancel
            </Button>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            {activeMission.instructions}
          </p>

          {isBrainstormMission && (
            <div className="mt-5 rounded-2xl border border-[#F5CDB4] dark:border-zinc-800 bg-[#FCE4D4]/55 dark:bg-zinc-900 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Rapid Idea Counter</span>
                <span className="text-[#F47A42]">{ideasList.length} / 30 ideas</span>
              </div>
              <ProgressBar value={ideasList.length} max={30} color="bg-[#F47A42]" />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ideaDraft}
                  onChange={(e) => setIdeaDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addIdea();
                    }
                  }}
                  placeholder="Type an unusual use for a paper cup and press Add..."
                  className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                />
                <Button type="button" size="sm" variant="xp" onClick={addIdea}>
                  <Plus className="h-4 w-4" /> Add Idea
                </Button>
              </div>
              {ideasList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {ideasList.map((idea, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-white dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium shadow-2xs"
                    >
                      {idx + 1}. {idea}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-zinc-500">
                Your Creative Submission &amp; Explanation
              </label>
              <textarea
                required
                minLength={5}
                rows={5}
                value={textResponse}
                onChange={(e) => setTextResponse(e.target.value)}
                placeholder="Write your ideas, observations, and creative reasoning..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
              <div>
                <div className="text-xs font-semibold">Attach Photos, Videos, or PDFs (Max 25 MB)</div>
                <div className="text-xs text-zinc-500">
                  {uploadedPaths.length} file(s) attached
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800">
                <Upload className="h-4 w-4" /> {uploading ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,video/mp4,video/webm,application/pdf"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-4 w-4 accent-[#F47A42]"
              />
              {isPublic ? <Globe className="h-3.5 w-3.5 text-emerald-600" /> : <Lock className="h-3.5 w-3.5" />}
              Allow sharing in batch showcase (your submissions stay private by default)
            </label>

            <div className="flex justify-end">
              <Button type="submit" loading={submitting} size="lg">
                <Send className="h-4 w-4" /> Submit Mission for Review
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {missionItems.map((m, idx) => {
          const canSubmit = !m.existingStatus || m.existingStatus === "resubmission_requested";
          return (
            <Card key={m.id} className="flex flex-col justify-between hover:border-[#F47A42] transition-colors">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-extrabold text-[#F47A42]">
                      0{idx + 1}.
                    </span>
                    <Badge tone={m.is_daily ? "emerald" : "indigo"}>
                      {m.is_daily ? "Daily Mission" : m.category.replace("_", " ")}
                    </Badge>
                    <Badge tone="neutral">{m.difficulty}</Badge>
                  </div>
                  <Badge tone="amber">+{m.xp_reward} XP</Badge>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold">{m.title}</h3>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{m.description}</p>

                {m.existingStatus && (
                  <div className="mt-3 rounded-xl bg-[#FCE4D4]/55 dark:bg-zinc-800/70 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold capitalize">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Status:{" "}
                      {m.existingStatus.replace("_", " ")}
                    </div>
                    {m.existingFeedback && (
                      <div className="mt-1 text-zinc-700 dark:text-zinc-300">
                        Review feedback: {m.existingFeedback}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 pt-4">
                <span className="text-xs text-zinc-500">~{m.estimated_minutes} min</span>
                {canSubmit ? (
                  <Button size="sm" variant="xp" onClick={() => setActiveMission(m)}>
                    {m.existingStatus === "resubmission_requested" ? "Resubmit Work" : "Start Mission"}
                  </Button>
                ) : (
                  <Badge tone="emerald">Submitted</Badge>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
