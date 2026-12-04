import React from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Zap } from "lucide-react";

/**
 * Tilted white squircle stat card with organic corner blob & floating circular icon.
 */
export function StatSquircleCard({
  value,
  subtitle,
  blobTone = "lime",
  tilt = "left",
  icon,
  href,
}: {
  value: string;
  subtitle: string;
  blobTone?: "lime" | "peach";
  tilt?: "left" | "right" | "none";
  icon: React.ReactNode;
  href?: string;
}) {
  const tiltClass =
    tilt === "left"
      ? "lg:-rotate-3 hover:rotate-0"
      : tilt === "right"
        ? "lg:rotate-2 hover:rotate-0"
        : "";
  const blobColor = blobTone === "lime" ? "#E7FA8C" : "#FCE4D4";
  const blobAccent = blobTone === "lime" ? "#CFF24E" : "#F3834E";
  const badgeBg = blobTone === "lime" ? "bg-[#DCF966] text-[#111113]" : "bg-[#F3834E] text-white";

  const content = (
    <div
      className={`group relative overflow-visible rounded-[28px] bg-white dark:bg-zinc-900 p-5 pt-7 shadow-[0_6px_26px_rgba(0,0,0,0.04)] transition-all duration-300 ${tiltClass}`}
    >
      {/* Floating Top-Left Circular Icon Badge */}
      <div
        className={`absolute -top-2.5 left-4 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-xs ${badgeBg}`}
      >
        {icon}
      </div>

      {/* Organic Corner Wave Blob */}
      <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 overflow-hidden rounded-tr-[28px]">
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <path
            d="M32,0 C55,22 36,46 66,56 C86,63 95,82 100,92 L100,0 Z"
            fill={blobColor}
            opacity="0.95"
          />
          <path
            d="M54,0 C70,18 58,36 82,45 C92,49 97,58 100,68 L100,0 Z"
            fill={blobAccent}
            opacity="0.38"
          />
        </svg>
      </div>

      <div className="relative z-10 mt-4">
        <div className="font-display text-2xl font-extrabold tracking-tight text-[#111113] dark:text-white">
          {value}
        </div>
        <div className="mt-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {subtitle}
        </div>
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="block">
      {content}
    </Link>
  ) : (
    content
  );
}

/**
 * Dashed quick-action squircle card with top-right black mini-tooltip & glowing Lime + button.
 */
export function DashedActionCard({
  label,
  href,
  tooltip = "Quick launch right here",
}: {
  label: string;
  href: string;
  tooltip?: string;
}) {
  return (
    <Link
      href={href}
      className="group relative flex min-h-[136px] flex-col items-center justify-center gap-2.5 rounded-[28px] border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-white/40 dark:bg-zinc-900/40 p-5 text-center transition-all hover:border-[#111113] dark:hover:border-[#DCF966] hover:bg-white dark:hover:bg-zinc-900"
    >
      <span className="absolute -top-2.5 right-3 rounded-xl bg-[#111113] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
        {tooltip}
      </span>
      <Zap className="h-3.5 w-3.5 text-[#111113] dark:text-[#DCF966]" />
      <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{label}</div>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E7FA8C] text-[#111113] shadow-[0_0_20px_rgba(220,249,102,0.85)] transition-transform group-hover:scale-110">
        <Plus className="h-5 w-5" />
      </div>
    </Link>
  );
}

/**
 * Coral Tangerine tilted highlight card matching "Go premium" card geometry.
 */
export function FeaturedCoralCard({
  title,
  headline,
  tags,
  href,
}: {
  title: string;
  headline: string;
  tags: string[];
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group relative block rounded-[28px] bg-[#F3834E] p-5 text-white shadow-[0_10px_28px_rgba(243,131,78,0.3)] transition-all duration-300 lg:-rotate-2 hover:rotate-0"
    >
      <div className="absolute -top-2.5 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F3834E] border-2 border-[#F7F8FA] text-white shadow-xs transition-transform group-hover:scale-110">
        <ArrowUpRight className="h-4 w-4" />
      </div>

      {/* Subtle organic SVG contour waves */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px] opacity-20">
        <svg viewBox="0 0 240 160" className="h-full w-full" preserveAspectRatio="none">
          <path d="M-10,120 Q70,70 150,115 T260,80" fill="none" stroke="white" strokeWidth="14" />
          <path d="M-10,150 Q90,95 170,140 T260,110" fill="none" stroke="white" strokeWidth="10" />
        </svg>
      </div>

      <div className="relative z-10">
        <div className="text-xs font-semibold text-white/95">{title}</div>
        <div className="mt-1 font-display text-2xl font-extrabold tracking-tight">{headline}</div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#111113]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

/**
 * Signature Mon-Sun stacked white-outlined pill chart + smooth gradient spline + floating widget tooltip.
 */
export function WeeklyStackedChart({
  title,
  days,
  floatingTitle = "Track creative flow",
  floatingPills = ["xp", "games"],
}: {
  title: string;
  days: Array<{ day: string; value: number; pillLabel: string; blocks: number }>;
  floatingTitle?: string;
  floatingPills?: [string, string];
}) {
  const maxBlocks = Math.max(4, ...days.map((d) => d.blocks));

  const points = days.map((d, idx) => {
    const x = 40 + idx * 78;
    const ratio = d.blocks / maxBlocks;
    const y = 135 - ratio * 95;
    return { x, y };
  });
  const pathD = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x},${pt.y}`;
    const prev = arr[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
  }, "");

  return (
    <div
      aria-label={title}
      className="relative rounded-[28px] bg-white dark:bg-zinc-900 p-6 shadow-[0_6px_26px_rgba(0,0,0,0.03)]"
    >
      <div className="relative overflow-x-auto">
        <div className="min-w-[460px]">
          {/* Day Headers */}
          <div className="mb-4 grid grid-cols-7 text-center text-xs font-medium text-zinc-400">
            {days.map((d) => (
              <div key={d.day}>{d.day}</div>
            ))}
          </div>

          {/* Stacked Pill Columns + Trendline SVG */}
          <div className="relative h-48">
            <svg
              viewBox="0 0 560 160"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="bentoLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#F3834E" />
                  <stop offset="55%" stopColor="#E4CF52" />
                  <stop offset="100%" stopColor="#CEF24E" />
                </linearGradient>
              </defs>
              <path
                d={pathD}
                fill="none"
                stroke="url(#bentoLineGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>

            {/* Floating Mini Tooltip Card matching screenshot */}
            <div className="absolute right-8 top-4 z-20 hidden sm:block rounded-2xl border border-zinc-100 dark:border-zinc-700 bg-white/95 dark:bg-zinc-800/95 p-3 shadow-[0_8px_24px_rgba(0,0,0,0.07)]">
              <div className="text-[11px] font-semibold leading-tight text-[#111113] dark:text-white">
                {floatingTitle}
              </div>
              <div className="mt-2 flex gap-1.5">
                <span className="rounded-full bg-[#F3834E] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {floatingPills[0]}
                </span>
                <span className="rounded-full bg-[#F7A278] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {floatingPills[1]}
                </span>
              </div>
            </div>

            <div className="relative z-10 grid h-full grid-cols-7 items-end gap-2 pb-1">
              {days.map((d) => (
                <div key={d.day} className="flex flex-col items-center gap-1">
                  <div className="rounded-xl bg-[#111113] dark:bg-white px-2.5 py-1.5 text-[11px] font-bold text-white dark:text-[#111113] shadow-xs">
                    {d.pillLabel}
                  </div>
                  {Array.from({ length: Math.max(0, d.blocks - 1) }).map((_, bi) => (
                    <div
                      key={bi}
                      className="h-7 w-9 rounded-xl border border-[#111113]/65 dark:border-zinc-600 bg-white/90 dark:bg-zinc-800/80"
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Electric Lime statistics card with white capsule progress bars.
 */
export function LimeStatsCard({
  title,
  icon,
  items,
  footerLabel,
  footerHref,
}: {
  title: string;
  icon: React.ReactNode;
  items: Array<{ label: string; percent: number; active?: boolean }>;
  footerLabel: string;
  footerHref: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-[28px] bg-[#E7FA8C] p-5 text-[#111113] shadow-[0_6px_26px_rgba(220,249,102,0.3)]">
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#111113] text-[#DCF966]">
            {icon}
          </div>
          <h3 className="font-display text-lg font-bold leading-tight">{title}</h3>
        </div>

        <div className="mt-5 space-y-2.5">
          {items.map((item) => (
            <div
              key={item.label}
              className="relative flex h-10 items-center overflow-hidden rounded-full bg-white/75 px-4 text-xs font-semibold"
            >
              <div
                className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
                  item.active ? "bg-[#CEF24E]" : "bg-white"
                }`}
                style={{ width: `${Math.max(18, Math.min(100, item.percent))}%` }}
              />
              <span className="relative z-10 flex w-full items-center justify-between">
                <span>{item.label}</span>
                <span className="font-bold text-zinc-600">{item.percent}%</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <Link
        href={footerHref}
        className="mt-5 flex items-center justify-between text-xs font-bold text-[#111113] hover:opacity-75"
      >
        <span>{footerLabel}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#111113]/25">
          →
        </span>
      </Link>
    </div>
  );
}
