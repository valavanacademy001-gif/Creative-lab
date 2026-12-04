"use client";

import React, { useState } from "react";
import { Globe, Lock } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui/DesignSystem";

interface PortfolioSub {
  id: string;
  title: string;
  text_response: string;
  status: string;
  is_public_in_portfolio: boolean;
  feedback?: string | null;
  total_score?: number | null;
}

interface PortfolioAttempt {
  id: string;
  title: string;
  score: number;
  xp_awarded: number;
  feedback: string;
}

export function CreativityPortfolioClient({
  initialSubmissions,
  attempts,
}: {
  initialSubmissions: PortfolioSub[];
  attempts: PortfolioAttempt[];
}) {
  const [subs, setSubs] = useState<PortfolioSub[]>(initialSubmissions);

  function togglePrivacy(id: string) {
    setSubs((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, is_public_in_portfolio: !s.is_public_in_portfolio } : s
      )
    );
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold">My Creative Universe (Portfolio)</h2>
        <p className="text-xs text-zinc-500">
          Compare your early creative attempts with recent work. Submissions stay private unless you toggle them shared.
        </p>
      </div>

      {subs.length > 0 || attempts.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {subs.map((sub) => (
            <div
              key={sub.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm">{sub.title}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => togglePrivacy(sub.id)}
                    className="cursor-pointer"
                    title="Toggle portfolio visibility"
                  >
                    <Badge tone={sub.is_public_in_portfolio ? "emerald" : "neutral"}>
                      {sub.is_public_in_portfolio ? (
                        <Globe className="h-3 w-3" />
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                      {sub.is_public_in_portfolio ? "Shared" : "Private"}
                    </Badge>
                  </button>
                  <Badge tone="indigo">{sub.status}</Badge>
                </div>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3">
                {sub.text_response}
              </p>
              {sub.feedback && (
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-2 text-xs text-emerald-800 dark:text-emerald-300">
                  Evaluation ({sub.total_score}/100): {sub.feedback}
                </div>
              )}
            </div>
          ))}

          {attempts.map((att) => (
            <div
              key={att.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{att.title}</span>
                <Badge tone="amber">
                  Score {att.score}/100 · +{att.xp_awarded} XP
                </Badge>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">{att.feedback}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Your Portfolio Is Ready"
          description="Complete games and creative missions to build your timeline of creative work."
        />
      )}
    </Card>
  );
}
