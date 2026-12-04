import React from "react";
import Link from "next/link";
import {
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
  BookOpen,
} from "lucide-react";

interface BentoGameCardProps {
  slug: string;
  title: string;
  description: string;
  category: string;
  baseXp: number;
  estimatedMinutes: number;
}

const CARD_THEMES: Record<
  string,
  { bg: string; glowA: string; glowB: string; icon: React.ComponentType<{ className?: string }> }
> = {
  "shape-master": {
    bg: "from-[#1A2930] via-[#0F1B21] to-[#080B0E]",
    glowA: "#F3834E",
    glowB: "#DCF966",
    icon: Shapes,
  },
  "word-connect": {
    bg: "from-[#182B2B] via-[#0E191B] to-[#080A0C]",
    glowA: "#DCF966",
    glowB: "#38BDF8",
    icon: Sparkles,
  },
  "visual-detective": {
    bg: "from-[#0D2C36] via-[#081A22] to-[#06090C]",
    glowA: "#38BDF8",
    glowB: "#DCF966",
    icon: Eye,
  },
  "colour-quest": {
    bg: "from-[#2E1E19] via-[#191110] to-[#0A090A]",
    glowA: "#F3834E",
    glowB: "#FDE047",
    icon: Palette,
  },
  "font-personality": {
    bg: "from-[#1D222B] via-[#11151B] to-[#080A0E]",
    glowA: "#E7FA8C",
    glowB: "#F3834E",
    icon: Type,
  },
  "design-doctor": {
    bg: "from-[#2B1D1B] via-[#181010] to-[#090809]",
    glowA: "#F3834E",
    glowB: "#FB7185",
    icon: Stethoscope,
  },
  "story-builder": {
    bg: "from-[#122B28] via-[#0B1B19] to-[#070B0B]",
    glowA: "#34D399",
    glowB: "#DCF966",
    icon: BookOpen,
  },
  "pattern-breaker": {
    bg: "from-[#1E2414] via-[#12160C] to-[#080A07]",
    glowA: "#DCF966",
    glowB: "#F3834E",
    icon: Zap,
  },
  "kern-master": {
    bg: "from-[#0E2832] via-[#08181F] to-[#060A0D]",
    glowA: "#DCF966",
    glowB: "#F3834E",
    icon: Compass,
  },
  "foney-font": {
    bg: "from-[#261E19] via-[#16110F] to-[#0A0909]",
    glowA: "#F3834E",
    glowB: "#FCE4D4",
    icon: Sparkles,
  },
  "cant-unsee-ui": {
    bg: "from-[#102630] via-[#0A181F] to-[#070A0D]",
    glowA: "#38BDF8",
    glowB: "#F3834E",
    icon: Layers,
  },
  "optical-hex-eye": {
    bg: "from-[#232613] via-[#14170C] to-[#080907]",
    glowA: "#DCF966",
    glowB: "#F3834E",
    icon: Crosshair,
  },
  "pen-master": {
    bg: "from-[#1B2230] via-[#111722] to-[#080B10]",
    glowA: "#F43F5E",
    glowB: "#2DD4BF",
    icon: PenTool,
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
    bg: "from-[#132930] via-[#0C191E] to-[#080A0D]",
    glowA: "#DCF966",
    glowB: "#F3834E",
    icon: Gamepad2,
  };
  const Icon = theme.icon;
  const { lead, last } = splitTitleWithItalicEnding(title);

  return (
    <Link
      href={`/student/games/${slug}`}
      className="group block rounded-[28px] bg-white dark:bg-zinc-800/90 p-1.5 shadow-[0_14px_32px_rgba(17,17,19,0.1)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_42px_rgba(17,17,19,0.18)]"
    >
      <div
        className={`relative flex min-h-[255px] flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-b ${theme.bg} p-4 text-center text-white`}
      >
        {/* Atmospheric Ambient Artwork Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-8 left-1/2 h-36 w-48 -translate-x-1/2 rounded-full opacity-35 blur-3xl transition-opacity duration-500 group-hover:opacity-55"
            style={{ backgroundColor: theme.glowA }}
          />
          <div
            className="absolute top-4 right-3 h-20 w-20 rounded-full opacity-20 blur-2xl"
            style={{ backgroundColor: theme.glowB }}
          />
          {/* Subtle fine organic rings & atmospheric horizon */}
          <svg
            viewBox="0 0 320 220"
            className="h-44 w-full opacity-25 transition-transform duration-700 group-hover:scale-105"
            preserveAspectRatio="xMidYMin slice"
          >
            <circle cx="160" cy="70" r="88" fill="none" stroke="white" strokeWidth="0.8" strokeDasharray="3 5" />
            <circle cx="160" cy="70" r="56" fill="none" stroke="white" strokeWidth="0.6" />
            <path
              d="M-10,145 Q95,90 175,130 T330,105"
              fill="none"
              stroke={theme.glowA}
              strokeWidth="1.2"
              opacity="0.7"
            />
            <path
              d="M-10,170 Q110,120 205,155 T330,135"
              fill="none"
              stroke="white"
              strokeWidth="0.7"
              opacity="0.45"
            />
          </svg>
          {/* Deep bottom vignette fade matching reference */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#090B0E]/65 to-[#06080A]" />
        </div>

        {/* Subtle Top Metadata Pills */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold">
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-zinc-200 backdrop-blur-md capitalize">
            {category.replace("_", " ")}
          </span>
          <span className="rounded-full bg-[#DCF966]/90 px-2 py-0.5 font-bold text-[#111113]">
            +{baseXp} XP · {estimatedMinutes}m
          </span>
        </div>

        {/* Centered Editorial Title, Description & Glossy Pill CTA */}
        <div className="relative z-10 mt-auto flex flex-col items-center pt-5">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/12 backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
            <Icon className="h-4 w-4 text-white" />
          </div>

          <h2 className="font-display text-lg font-bold tracking-tight text-white">
            {lead && <span>{lead} </span>}
            <span className="font-serif italic font-normal">{last}.</span>
          </h2>

          <p className="mt-1.5 max-w-[210px] text-[11px] leading-snug text-zinc-300/85 line-clamp-2">
            {description}
          </p>

          <div className="mt-3.5 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-white to-zinc-200 px-4.5 py-1.5 text-[11px] font-bold text-[#111113] shadow-[0_6px_16px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.95)] transition-transform duration-200 group-hover:scale-105">
            Play now
          </div>
        </div>
      </div>
    </Link>
  );
}
