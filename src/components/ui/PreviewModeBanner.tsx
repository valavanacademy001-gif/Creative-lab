import Link from "next/link";
import { Eye } from "lucide-react";

export function PreviewModeBanner({ role }: { role: "student" | "trainer" | "admin" }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-xs shadow-2xs">
      <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-200">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#DCF966] text-[#111113]">
          <Eye className="h-3.5 w-3.5" />
        </span>
        <span>
          <strong>Studio UI Preview</strong> — Exploring{" "}
          <span className="capitalize font-semibold">{role}</span> Dashboard before connecting
          Supabase.
        </span>
      </div>
      <div className="flex items-center gap-1.5 font-semibold">
        <Link
          href="/student"
          className={`rounded-full px-3.5 py-1 transition-colors ${
            role === "student"
              ? "bg-[#111113] text-white dark:bg-[#DCF966] dark:text-[#111113]"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200"
          }`}
        >
          Student Dashboard
        </Link>
        <Link
          href="/admin"
          className={`rounded-full px-3.5 py-1 transition-colors ${
            role === "admin"
              ? "bg-[#F47A42] text-white"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200"
          }`}
        >
          Admin Dashboard
        </Link>
      </div>
    </div>
  );
}
