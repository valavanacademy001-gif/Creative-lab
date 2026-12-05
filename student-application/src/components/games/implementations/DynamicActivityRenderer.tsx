"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { Button } from "@/components/ui/DesignSystem";

export function DynamicActivityRenderer({
  instructions,
  onSubmitAttempt,
  submitting,
}: GameComponentProps & { instructions: string }) {
  const [responseText, setResponseText] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({ responseText });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-4 text-sm text-slate-700 dark:text-slate-300">
        {instructions}
      </div>
      <textarea
        required
        minLength={10}
        rows={5}
        value={responseText}
        onChange={(e) => setResponseText(e.target.value)}
        placeholder="Enter your creative response..."
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm"
      />
      <div className="flex justify-end">
        <Button type="submit" loading={submitting} size="lg">
          <Send className="h-4 w-4" /> Submit Activity
        </Button>
      </div>
    </form>
  );
}
