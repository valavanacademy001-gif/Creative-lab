import Link from "next/link";
import { Eye } from "lucide-react";

export function PreviewModeBanner({ role }: { role: "student" | "admin" }) {
  const studentUrl = process.env.NEXT_PUBLIC_STUDENT_APP_URL ?? "http://localhost:3000/student";

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-xs shadow-2xs">
      <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-200">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#DCF966] text-[#111113]">
          <Eye className="h-3.5 w-3.5" />
        </span>
        <span>
          <strong>Studio UI Preview</strong> — Exploring{" "}
          <span className="capitalize font-semibold">{role}</span> Website (localhost:3001).
        </span>
      </div>
      <div className="flex items-center gap-1.5 font-semibold">
        <a
          href={studentUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-3.5 py-1 text-zinc-700 dark:text-zinc-300 hover:bg-[#E7FA8C] hover:text-[#111113] transition-colors"
        >
          Student App (3000) ↗
        </a>
        <Link
          href="/admin"
          className="rounded-full bg-[#F47A42] px-3.5 py-1 text-white"
        >
          Admin Console
        </Link>
      </div>
    </div>
  );
}
