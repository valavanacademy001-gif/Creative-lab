"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { AlertBanner, Button, Card } from "@/components/ui/DesignSystem";

export function AdminXpClient({
  students,
  transactions,
}: {
  students: Array<{ id: string; full_name: string }>;
  transactions: Array<{
    id: string;
    studentName: string;
    amount: number;
    source_type: string;
    description: string;
    created_at: string;
  }>;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [amount, setAmount] = useState(50);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/xp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, amount, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "XP adjustment failed." });
        return;
      }
      setMsg({ tone: "success", text: "Verified XP ledger entry recorded!" });
      setDescription("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold">Manual Verified XP Adjustment</h2>
        <form onSubmit={handleAdjust} className="mt-4 grid gap-4 sm:grid-cols-4">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={3}
            placeholder="Reason (logged in audit trail)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <div>
            <Button type="submit" loading={loading} disabled={!studentId}>
              <Zap className="h-4 w-4" /> Record XP Entry
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-lg font-bold">Append-Only XP Ledger</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {transactions.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-semibold">{t.studentName}</span> · {t.description}
                <div className="text-xs text-slate-500">
                  {t.source_type} · {new Date(t.created_at).toLocaleString()}
                </div>
              </div>
              <span className="font-bold text-[#F47A42]">
                {t.amount > 0 ? `+${t.amount}` : t.amount} XP
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
