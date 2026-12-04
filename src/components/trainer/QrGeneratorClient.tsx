"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { QrCode, Clock } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

interface BatchOpt {
  id: string;
  name: string;
  code: string;
}

interface MissionOpt {
  id: string;
  title: string;
}

export function QrGeneratorClient({
  batches,
  missions,
  recentSessions,
  previewMode = false,
}: {
  batches: BatchOpt[];
  missions: MissionOpt[];
  recentSessions: Array<{
    id: string;
    title: string;
    session_code: string;
    expires_at: string;
    xp_reward: number;
  }>;
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [batchId, setBatchId] = useState(batches[0]?.id ?? "");
  const [missionId, setMissionId] = useState("");
  const [title, setTitle] = useState("");
  const [xpReward, setXpReward] = useState(100);
  const [expiresInMinutes, setExpiresInMinutes] = useState(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<{
    sessionCode: string;
    qrDataUrl: string;
    joinUrl: string;
    expiresAt: string;
  } | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = previewMode ? "/api/qr/preview" : "/api/qr/generate";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          missionId: missionId || null,
          title,
          xpReward,
          expiresInMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate QR session.");
        return;
      }
      setGenerated(data);
      if (!previewMode) router.refresh();
    } catch {
      setError("Network error generating QR session.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && <AlertBanner tone="error" message={error} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold">Create Classroom QR Session</h2>
          <form onSubmit={handleGenerate} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Activity Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Physical Paper Tower Challenge"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Target Batch
              </label>
              <select
                required
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                Linked Mission (Optional)
              </label>
              <select
                value={missionId}
                onChange={(e) => setMissionId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              >
                <option value="">Standalone Classroom Check-in</option>
                {missions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  XP Reward
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={xpReward}
                  onChange={(e) => setXpReward(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Expiry (Minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={expiresInMinutes}
                  onChange={(e) => setExpiresInMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <Button type="submit" loading={loading} disabled={!batchId} size="lg" className="w-full">
              <QrCode className="h-4 w-4" /> Generate Time-Limited QR
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          {generated ? (
            <div className="space-y-4">
              <Badge tone="emerald">Live Classroom QR Ready</Badge>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={generated.qrDataUrl}
                alt="Classroom QR Code"
                className="mx-auto h-60 w-60 rounded-2xl border border-slate-200 bg-white p-2"
              />
              <div className="font-mono text-2xl font-extrabold tracking-widest text-[#F47A42]">
                {generated.sessionCode}
              </div>
              <div className="text-xs text-slate-500 flex items-center justify-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Expires{" "}
                {new Date(generated.expiresAt).toLocaleTimeString()}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-500">
              Generate a signed QR code to project on the classroom screen. Students scan or enter
              the session code to join and upload work.
            </div>
          )}
        </Card>
      </div>

      {recentSessions.length > 0 && (
        <Card>
          <h2 className="mb-3 font-display text-base font-bold">Recent Classroom QR Sessions</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentSessions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs"
              >
                <div className="font-bold">{s.title}</div>
                <div className="mt-1 font-mono text-[#F47A42]">{s.session_code}</div>
                <div className="mt-1 text-slate-500">
                  +{s.xp_reward} XP · Expires {new Date(s.expires_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
