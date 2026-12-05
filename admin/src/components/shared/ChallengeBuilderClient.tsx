"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

export function ChallengeBuilderClient({
  batches,
  existingMissions,
}: {
  batches: Array<{ id: string; name: string; code: string }>;
  existingMissions: Array<{
    id: string;
    title: string;
    category: string;
    difficulty: string;
    xp_reward: number;
    is_published: boolean;
    is_daily: boolean;
  }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [templateType, setTemplateType] = useState("observation");
  const [skillCategory, setSkillCategory] = useState("observation");
  const [missionCategory, setMissionCategory] = useState("observation");
  const [difficulty, setDifficulty] = useState("beginner");
  const [estimatedMinutes, setEstimatedMinutes] = useState(15);
  const [xpReward, setXpReward] = useState(100);
  const [submissionFormat, setSubmissionFormat] = useState("mixed");
  const [batchId, setBatchId] = useState("");
  const [isDaily, setIsDaily] = useState(true);
  const [isTimed, setIsTimed] = useState(false);
  const [isTeamChallenge, setIsTeamChallenge] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          instructions,
          templateType,
          skillCategory,
          missionCategory,
          difficulty,
          estimatedMinutes,
          xpReward,
          submissionFormat,
          isDaily,
          isTimed,
          isTeamChallenge,
          isPublished: true,
          batchId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Failed to publish challenge." });
        return;
      }
      setMsg({ tone: "success", text: `Challenge "${title}" created & published!` });
      setTitle("");
      setDescription("");
      setInstructions("");
      router.refresh();
    } catch {
      setMsg({ tone: "error", text: "Network error creating challenge." });
    } finally {
      setLoading(false);
    }
  }

  async function togglePublish(missionId: string, current: boolean) {
    await fetch("/api/admin/challenges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missionId, isPublished: !current }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold">No-Code Challenge & Mission Builder</h2>
        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 5 Textures Photo Hunt"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Activity Template
              </label>
              <select
                value={templateType}
                onChange={(e) => setTemplateType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              >
                <option value="observation">Observation</option>
                <option value="drawing">Drawing</option>
                <option value="visual_puzzle">Visual Puzzle</option>
                <option value="imagination">Imagination</option>
                <option value="word_association">Word Association</option>
                <option value="colour_matching">Colour Matching</option>
                <option value="typography">Typography</option>
                <option value="storytelling">Storytelling</option>
                <option value="problem_solving">Problem Solving</option>
                <option value="physical_activity">Physical Activity</option>
                <option value="text_question">Text Question</option>
                <option value="mcq">Multiple-Choice</option>
                <option value="image_question">Image-Based Question</option>
                <option value="file_submission">File Submission</option>
                <option value="video_submission">Video Submission</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Short Summary
            </label>
            <input
              type="text"
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="One-sentence mission objective shown on student cards..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Student Instructions
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Step-by-step instructions and submission expectations..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Mission Type
              </label>
              <select
                value={missionCategory}
                onChange={(e) => setMissionCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              >
                <option value="observation">Observation</option>
                <option value="imagination">Imagination</option>
                <option value="visual_thinking">Visual Thinking</option>
                <option value="problem_solving">Problem Solving</option>
                <option value="physical_activity">Physical Activity</option>
                <option value="weekly_challenge">Weekly Challenge</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Skill Tracked
              </label>
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              >
                <option value="observation">Observation</option>
                <option value="imagination">Imagination</option>
                <option value="visual_thinking">Visual Thinking</option>
                <option value="problem_solving">Problem Solving</option>
                <option value="originality">Originality</option>
                <option value="creative_confidence">Creative Confidence</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Submission
              </label>
              <select
                value={submissionFormat}
                onChange={(e) => setSubmissionFormat(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              >
                <option value="mixed">Mixed (Text + Media)</option>
                <option value="text">Text</option>
                <option value="photo">Photo</option>
                <option value="video">Video</option>
                <option value="drawing">Drawing</option>
                <option value="file">File</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                XP Reward
              </label>
              <input
                type="number"
                min={10}
                max={1000}
                value={xpReward}
                onChange={(e) => setXpReward(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Est. Mins
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isDaily} onChange={(e) => setIsDaily(e.target.checked)} />
              Daily Mission
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isTimed} onChange={(e) => setIsTimed(e.target.checked)} />
              Timed Activity
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isTeamChallenge}
                onChange={(e) => setIsTeamChallenge(e.target.checked)}
              />
              Team Challenge
            </label>
            {batches.length > 0 && (
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
              >
                <option value="">All Batches (Global)</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    Assign to: {b.name} ({b.code})
                  </option>
                ))}
              </select>
            )}
          </div>

          <Button type="submit" loading={loading} size="lg">
            <PlusCircle className="h-4 w-4" /> Create & Publish Mission
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-lg font-bold">Published & Draft Missions</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {existingMissions.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <div className="font-bold">{m.title}</div>
                <div className="text-xs text-slate-500">
                  {m.category} · {m.difficulty} · +{m.xp_reward} XP
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={m.is_published ? "emerald" : "neutral"}>
                  {m.is_published ? "Published" : "Unpublished"}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => togglePublish(m.id, m.is_published)}
                >
                  {m.is_published ? "Unpublish" : "Publish"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
