import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Compass,
  Crosshair,
  Eye,
  Gamepad2,
  Layers,
  Palette,
  PenTool,
  Shapes,
  Sparkles,
  Stethoscope,
  Type,
  Zap,
  LayoutTemplate,
  ALargeSmall,
} from "lucide-react";

interface BentoGameCardProps {
  slug: string;
  title: string;
  description: string;
  category: string;
  baseXp: number;
  estimatedMinutes: number;
}

type HomePaletteTone = "white-lime" | "white-peach" | "lime" | "peach" | "coral";

interface CardThemeSpec {
  tone: HomePaletteTone;
  icon: React.ComponentType<{ className?: string }>;
}

const CARD_THEMES: Record<string, CardThemeSpec> = {
  "shape-master": { tone: "white-lime", icon: Shapes },
  "word-connect": { tone: "lime", icon: Sparkles },
  "visual-detective": { tone: "white-peach", icon: Eye },
  "colour-quest": { tone: "coral", icon: Palette },
  "font-personality": { tone: "peach", icon: Type },
  "design-doctor": { tone: "white-peach", icon: Stethoscope },
  "story-builder": { tone: "white-lime", icon: BookOpen },
  "pattern-breaker": { tone: "lime", icon: Zap },
  "kern-master": { tone: "coral", icon: Compass },
  "foney-font": { tone: "peach", icon: Sparkles },
  "cant-unsee-ui": { tone: "white-lime", icon: Layers },
  "optical-hex-eye": { tone: "white-peach", icon: Crosshair },
  "pen-master": { tone: "lime", icon: PenTool },
  "layout-fixer": { tone: "peach", icon: LayoutTemplate },
  "font-pairing": { tone: "white-lime", icon: ALargeSmall },
  "color-combo": { tone: "coral", icon: Palette },
};

const TONE_STYLES: Record<
  HomePaletteTone,
  {
    surface: string;
    waveStroke: string;
    blobFill: string;
    ringStroke: string;
    categoryPill: string;
    xpPill: string;
    iconWrap: string;
    titleText: string;
    descText: string;
    ctaPill: string;
  }
> = {
  "white-lime": {
    surface: "bg-white border border-zinc-200/80 dark:bg-zinc-900 dark:border-zinc-800",
    waveStroke: "#CFF24E",
    blobFill: "#E7FA8C",
    ringStroke: "#111113",
    categoryPill: "bg-[#F5F5F5] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
    xpPill: "bg-[#E7FA8C] text-[#111113]",
    iconWrap: "bg-[#E7FA8C] text-[#111113]",
    titleText: "text-[#111113] dark:text-white",
    descText: "text-zinc-600 dark:text-zinc-400",
    ctaPill: "bg-[#111113] text-white group-hover:bg-black dark:bg-[#E7FA8C] dark:text-[#111113]",
  },
  "white-peach": {
    surface: "bg-white border border-zinc-200/80 dark:bg-zinc-900 dark:border-zinc-800",
    waveStroke: "#F3834E",
    blobFill: "#FCE4D4",
    ringStroke: "#111113",
    categoryPill: "bg-[#FCE4D4]/75 text-[#9A4216] dark:bg-zinc-800 dark:text-[#FCE4D4]",
    xpPill: "bg-[#E7FA8C] text-[#111113]",
    iconWrap: "bg-[#F3834E] text-white",
    titleText: "text-[#111113] dark:text-white",
    descText: "text-zinc-600 dark:text-zinc-400",
    ctaPill: "bg-[#111113] text-white group-hover:bg-black dark:bg-white dark:text-[#111113]",
  },
  lime: {
    surface: "bg-[#E7FA8C] border border-[#D4EE66] dark:bg-[#1E2412] dark:border-[#DCF966]/30",
    waveStroke: "#FFFFFF",
    blobFill: "#DCF966",
    ringStroke: "#111113",
    categoryPill: "bg-white/80 text-[#111113] dark:bg-black/40 dark:text-[#E7FA8C]",
    xpPill: "bg-[#111113] text-[#E7FA8C]",
    iconWrap: "bg-[#111113] text-[#E7FA8C]",
    titleText: "text-[#111113] dark:text-white",
    descText: "text-[#111113]/75 dark:text-zinc-300",
    ctaPill: "bg-white text-[#111113] shadow-sm group-hover:bg-[#111113] group-hover:text-white",
  },
  peach: {
    surface: "bg-[#FCE4D4] border border-[#F5CDB4] dark:bg-[#261B16] dark:border-[#F3834E]/30",
    waveStroke: "#F3834E",
    blobFill: "#FFFFFF",
    ringStroke: "#F3834E",
    categoryPill: "bg-white/85 text-[#111113] dark:bg-black/40 dark:text-[#FCE4D4]",
    xpPill: "bg-[#F3834E] text-white",
    iconWrap: "bg-[#111113] text-white dark:bg-[#F3834E]",
    titleText: "text-[#111113] dark:text-white",
    descText: "text-[#111113]/75 dark:text-zinc-300",
    ctaPill: "bg-[#111113] text-white group-hover:bg-[#F3834E]",
  },
  coral: {
    surface: "bg-[#F3834E] border border-[#E6733E] dark:bg-[#B84C1C] dark:border-[#F3834E]/40",
    waveStroke: "#FFFFFF",
    blobFill: "#FCE4D4",
    ringStroke: "#FFFFFF",
    categoryPill: "bg-white/20 text-white backdrop-blur-sm",
    xpPill: "bg-[#E7FA8C] text-[#111113]",
    iconWrap: "bg-white text-[#F3834E]",
    titleText: "text-white",
    descText: "text-white/90",
    ctaPill: "bg-white text-[#111113] shadow-sm group-hover:bg-[#E7FA8C]",
  },
};

function splitTitleWithItalicEnding(title: string): { lead: string; last: string } {
  const parts = title.trim().split(" ");
  if (parts.length <= 1) return { lead: "", last: title };
  const last = parts.pop()!;
  return { lead: parts.join(" "), last };
}

export function BentoGameCard({
  slug,
  title,
  description,
  category,
  baseXp,
  estimatedMinutes,
}: BentoGameCardProps) {
  const theme = CARD_THEMES[slug] ?? {
    tone: "white-lime" as const,
    icon: Gamepad2,
  };
  const palette = TONE_STYLES[theme.tone];
  const Icon = theme.icon;
  const { lead, last } = splitTitleWithItalicEnding(title);

  return (
    <Link
      href={`/student/games/${slug}`}
      className="group block rounded-[28px] shadow-[0_6px_26px_rgba(17,17,19,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(17,17,19,0.1)]"
    >
      <div
        className={`relative flex min-h-[255px] flex-col justify-between overflow-hidden rounded-[28px] p-5 text-center ${palette.surface}`}
      >
        {/* Home Bento Decorative Corner Blob & Contour Lines */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute right-0 top-0 h-28 w-28 opacity-85">
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <path
                d="M32,0 C55,22 36,46 66,56 C86,63 95,82 100,92 L100,0 Z"
                fill={palette.blobFill}
                opacity="0.75"
              />
            </svg>
          </div>
          <svg
            viewBox="0 0 320 220"
            className="h-44 w-full opacity-25 transition-transform duration-700 group-hover:scale-105"
            preserveAspectRatio="xMidYMin slice"
          >
            <circle
              cx="160"
              cy="72"
              r="86"
              fill="none"
              stroke={palette.ringStroke}
              strokeOpacity="0.18"
              strokeWidth="0.9"
              strokeDasharray="3 5"
            />
            <circle
              cx="160"
              cy="72"
              r="54"
              fill="none"
              stroke={palette.ringStroke}
              strokeOpacity="0.14"
              strokeWidth="0.8"
            />
            <path
              d="M-10,145 Q95,95 175,135 T330,108"
              fill="none"
              stroke={palette.waveStroke}
              strokeWidth="1.8"
              opacity="0.65"
            />
          </svg>
        </div>

        {/* Top Metadata Pills matching Home Card Badges */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold">
          <span className={`rounded-full px-2.5 py-0.5 capitalize ${palette.categoryPill}`}>
            {category.replace("_", " ")}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 font-bold ${palette.xpPill}`}>
            +{baseXp} XP · {estimatedMinutes}m
          </span>
        </div>

        {/* Centered Title, Description & Home-style CTA Pill */}
        <div className="relative z-10 mt-auto flex flex-col items-center pt-5">
          <div
            className={`mb-2.5 flex h-10 w-10 items-center justify-center rounded-full shadow-xs transition-transform duration-300 group-hover:scale-110 ${palette.iconWrap}`}
          >
            <Icon className="h-4 w-4" />
          </div>

          <h2 className={`font-display text-lg font-bold tracking-tight ${palette.titleText}`}>
            {lead && <span>{lead} </span>}
            <span className="font-serif italic font-normal">{last}.</span>
          </h2>

          <p className={`mt-1.5 max-w-[215px] text-[11px] leading-snug line-clamp-2 ${palette.descText}`}>
            {description}
          </p>

          <div
            className={`mt-4 inline-flex items-center justify-center rounded-full px-5 py-1.5 text-[11px] font-bold transition-all duration-200 group-hover:scale-105 ${palette.ctaPill}`}
          >
            Play now
          </div>
        </div>
      </div>
    </Link>
  );
}
