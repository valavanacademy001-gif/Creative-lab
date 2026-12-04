"use client";

import React, { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Card } from "@/components/ui/DesignSystem";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
}

export function StudentNotificationsClient({
  initialItems,
}: {
  initialItems: NotificationItem[];
}) {
  const [readIds, setReadIds] = useState<string[]>([]);

  const unreadCount = initialItems.filter((n) => !readIds.includes(n.id)).length;

  function markAllRead() {
    setReadIds(initialItems.map((n) => n.id));
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <Bell className="h-4 w-4 text-[#F47A42]" /> Activity Feed
          {unreadCount > 0 && (
            <span className="rounded-full bg-[#F47A42] px-2 py-0.5 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </h2>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-[#F47A42] cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark read
          </button>
        )}
      </div>

      {initialItems.length > 0 ? (
        <div className="space-y-2.5">
          {initialItems.map((n) => {
            const isRead = readIds.includes(n.id);
            return (
              <div
                key={n.id}
                className={`rounded-xl p-3 text-xs transition-opacity ${
                  isRead
                    ? "bg-zinc-100/70 dark:bg-zinc-800/40 opacity-65"
                    : "bg-[#FCE4D4]/55 dark:bg-zinc-800/80 border border-[#F5CDB4] dark:border-zinc-700"
                }`}
              >
                <div className="font-bold text-[#18181B] dark:text-white">{n.title}</div>
                <div className="mt-0.5 text-zinc-600 dark:text-zinc-400">{n.message}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-zinc-500">No recent notifications yet.</p>
      )}
    </Card>
  );
}
