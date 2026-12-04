"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

export function AdminBatchesClient({
  batches,
  trainers,
}: {
  batches: Array<{ id: string; name: string; code: string; mode: string; description: string }>;
  trainers: Array<{ id: string; full_name: string }>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"hybrid" | "offline" | "online">("hybrid");
  const [scheduleText, setScheduleText] = useState("");
  const [description, setDescription] = useState("");
  const [trainerId, setTrainerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, mode, scheduleText, description, trainerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Could not create batch." });
        return;
      }
      setMsg({ tone: "success", text: `Batch "${name}" created!` });
      setName("");
      setCode("");
      setDescription("");
      setScheduleText("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold">Create New Batch</h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Batch Name (e.g., Cohort Alpha)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Batch Code (e.g., VA-2026-A)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "hybrid" | "offline" | "online")}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="hybrid">Hybrid</option>
            <option value="offline">Offline Classroom</option>
            <option value="online">Online</option>
          </select>
          <input
            type="text"
            placeholder="Schedule (e.g., Mon/Wed/Fri 10AM)"
            value={scheduleText}
            onChange={(e) => setScheduleText(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <select
            value={trainerId}
            onChange={(e) => setTrainerId(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="">Assign Primary Trainer (Optional)</option>
            {trainers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={loading}>
              <Layers className="h-4 w-4" /> Create Batch
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {batches.map((b) => (
          <Card key={b.id}>
            <div className="flex items-center justify-between">
              <Badge tone="indigo">{b.code}</Badge>
              <Badge tone="sky">{b.mode}</Badge>
            </div>
            <h3 className="mt-3 font-display text-lg font-bold">{b.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{b.description || "Valavan Academy Batch"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
