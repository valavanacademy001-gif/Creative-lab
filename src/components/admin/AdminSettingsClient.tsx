"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings } from "lucide-react";
import { AlertBanner, Button, Card } from "@/components/ui/DesignSystem";

export function AdminSettingsClient({
  settings,
}: {
  settings: Array<{ key: string; value: unknown; description: string }>;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function toggleBoolSetting(key: string, current: unknown) {
    setSaving(key);
    setMsg(null);
    const nextVal = !(current === true || current === "true");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: nextVal }),
      });
      if (!res.ok) {
        setMsg({ tone: "error", text: "Failed to save setting." });
        return;
      }
      setMsg({ tone: "success", text: `Updated ${key} to ${String(nextVal)}.` });
      router.refresh();
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="space-y-4">
      {msg && <AlertBanner tone={msg.tone} message={msg.text} />}
      {settings.map((s) => {
        const isBool = typeof s.value === "boolean" || s.value === "true" || s.value === "false";
        return (
          <Card key={s.key} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono text-sm font-bold flex items-center gap-2">
                <Settings className="h-4 w-4 text-slate-500" /> {s.key}
              </div>
              <div className="mt-1 text-xs text-slate-500">{s.description}</div>
            </div>
            {isBool ? (
              <Button
                size="sm"
                variant="outline"
                loading={saving === s.key}
                onClick={() => toggleBoolSetting(s.key, s.value)}
              >
                {s.value === true || s.value === "true" ? "Enabled" : "Disabled"}
              </Button>
            ) : (
              <pre className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 font-mono text-xs">
                {JSON.stringify(s.value)}
              </pre>
            )}
          </Card>
        );
      })}
    </div>
  );
}
