"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { AlertBanner, Badge, Button, Card } from "@/components/ui/DesignSystem";

interface UserRow {
  id: string;
  full_name: string;
  display_name: string;
  email: string;
  role: string;
  student_mode: string;
  status: string;
  total_xp?: number;
}

export function AdminUsersClient({
  roleTarget,
  users,
  batches,
}: {
  roleTarget: "student" | "trainer";
  users: UserRow[];
  batches: Array<{ id: string; name: string; code: string }>;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [studentMode, setStudentMode] = useState<"online" | "offline" | "hybrid">("online");
  const [batchId, setBatchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          fullName,
          displayName: displayName || fullName,
          role: roleTarget,
          studentMode,
          batchId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error || "Failed to provision account." });
        return;
      }
      setMsg({ tone: "success", text: `Provisioned ${roleTarget} account for ${email}.` });
      setEmail("");
      setPassword("");
      setFullName("");
      setDisplayName("");
      router.refresh();
    } catch {
      setMsg({ tone: "error", text: "Network error creating user." });
    } finally {
      setLoading(false);
    }
  }

  async function toggleSuspend(userId: string, currentStatus: string) {
    const next = currentStatus === "active" ? "suspended" : "active";
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, status: next }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold capitalize">
          Create Academy {roleTarget} Account
        </h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Display Name (optional)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Academy Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Temporary Password (8+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
          {roleTarget === "student" && (
            <select
              value={studentMode}
              onChange={(e) => setStudentMode(e.target.value as "online" | "offline" | "hybrid")}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="online">Online Student</option>
              <option value="offline">Offline Classroom Student</option>
              <option value="hybrid">Hybrid Student</option>
            </select>
          )}
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="">Assign Batch (Optional)</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>

          <div className="sm:col-span-2 lg:col-span-3">
            <Button type="submit" loading={loading}>
              <UserPlus className="h-4 w-4" /> Provision {roleTarget}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Status</th>
              {roleTarget === "student" && <th className="px-4 py-3 text-right">XP</th>}
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-semibold">{u.full_name}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge tone="sky">{u.student_mode}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.status === "active" ? "emerald" : "rose"}>{u.status}</Badge>
                </td>
                {roleTarget === "student" && (
                  <td className="px-4 py-3 text-right font-bold text-[#F47A42]">
                    {(u.total_xp ?? 0).toLocaleString()}
                  </td>
                )}
                <td className="px-4 py-3 text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleSuspend(u.id, u.status)}
                  >
                    {u.status === "active" ? "Suspend" : "Activate"}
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
