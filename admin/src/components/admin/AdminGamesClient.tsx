"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Gamepad2 } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

export function AdminGamesClient({
  games,
}: {
  games: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    base_xp: number;
    is_enabled: boolean;
    evaluation_mode: string;
  }>;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("imagination");
  const [instructions, setInstructions] = useState("");
  const [baseXp, setBaseXp] = useState(20);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleCreateGame(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, title, description, category, instructions, baseXp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Failed to create game." });
        return;
      }
      setMsg({ tone: "success", text: `Custom game "${title}" added to Creative Lab!` });
      setSlug("");
      setTitle("");
      setDescription("");
      setInstructions("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function toggleEnabled(gameId: string, current: boolean) {
    await fetch("/api/admin/games", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId, isEnabled: !current }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold">Add New DB-Driven Game Without Code</h2>
        <form onSubmit={handleCreateGame} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Game Title (e.g., Metaphor Sprint)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="URL Slug (e.g., metaphor-sprint)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="imagination">Imagination</option>
            <option value="observation">Observation</option>
            <option value="visual_thinking">Visual Thinking</option>
            <option value="lateral_thinking">Lateral Thinking</option>
            <option value="problem_solving">Problem Solving</option>
          </select>
          <input
            type="number"
            min={5}
            max={500}
            value={baseXp}
            onChange={(e) => setBaseXp(Number(e.target.value))}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Short Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Player Instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
          />
          <div>
            <Button type="submit" loading={loading}>
              <Gamepad2 className="h-4 w-4" /> Register New Game
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Game</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Base XP</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Toggle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {games.map((g) => (
              <tr key={g.id}>
                <td className="px-4 py-3 font-semibold">{g.title}</td>
                <td className="px-4 py-3 text-xs">{g.category}</td>
                <td className="px-4 py-3 font-bold text-[#F47A42]">{g.base_xp} XP</td>
                <td className="px-4 py-3">
                  <Badge tone={g.is_enabled ? "emerald" : "neutral"}>
                    {g.is_enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleEnabled(g.id, g.is_enabled)}
                  >
                    {g.is_enabled ? "Disable" : "Enable"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
