"use client";

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Lightbulb, Minus, PenLine, Play, Plus, Redo2, RotateCcw, Send, Undo2 } from "lucide-react";
import { useUndoable, useUndoKeys } from "./use-undoable";
import type { GameComponentProps } from "@/lib/game-engine/types";
import type { DifficultyLevel } from "@/types/database";
import { PAIRING_FONT_FAMILY } from "@/lib/fonts/pairing-fonts";
import {
  FONT_BRIEF_RULES,
  FONT_VARIANTS,
  GAP_LIMITS,
  GAP_TARGET,
  LINE_HEIGHT_LIMITS,
  LINE_HEIGHT_TARGET,
  PAIRING_FONTS,
  PAIRING_FONT_IDS,
  PARA_RANGE,
  SIZE_LIMITS,
  SUB_RANGE,
  TRACKING_LIMITS,
  getFontVariant,
  idealChoice,
  scoreFontPairing,
  trackingTarget,
  type BriefLevel,
  type CheckGroup,
  type FontBriefRule,
  type PairingChoice,
  type PairingFix,
  type PairingFontId,
  type PairingMode,
  type PairingScore,
  type Range,
  type TextAlign,
  type TextRole,
  type TextStyleChoice,
} from "@/lib/game-engine/font-pairing";

/** Design size of the preview page (scaled to fit the stage). */
const CARD_W = 960;
const CARD_H = 600;
const RED = "#FF3B30";
const GREEN = "#22C55E";
const BLUE = "#3B82F6";
export const FONT_PAIRING_PASS_MARKS = 75;

// ============================================================================
// Brief copy (original content) for each rule
// ============================================================================

interface BriefCopy {
  client: string;
  eyebrow: string;
  heading: string;
  sub: string;
  para: string;
  cta: string;
  accent: string;
}

const BRIEF_COPY: Record<string, BriefCopy> = {
  "tech-startup": {
    client: "Launchpad",
    eyebrow: "Product launch",
    heading: "Ship Faster, Together",
    sub: "The all-in-one workspace for growing product teams",
    para: "Plan sprints, track releases and share updates in one place. Launchpad keeps designers, developers and founders moving at the same speed.",
    cta: "Start free trial",
    accent: "#4F46E5",
  },
  "luxury-fashion": {
    client: "Maison Aurelle",
    eyebrow: "Autumn / Winter 2026",
    heading: "Timeless Elegance",
    sub: "The new couture collection, crafted by hand in small batches",
    para: "Soft wool, silk linings and quiet details. Every piece is designed to be worn for decades, not for a single season.",
    cta: "Explore collection",
    accent: "#8B6B3E",
  },
  corporate: {
    client: "Apex Partners",
    eyebrow: "Business consulting",
    heading: "Grow With Clarity",
    sub: "Strategy, finance and operations for ambitious companies",
    para: "We help leadership teams turn complex numbers into clear decisions, with practical plans your people can follow from day one.",
    cta: "Book a consultation",
    accent: "#0F4C81",
  },
  "bold-branding": {
    client: "Northline Studio",
    eyebrow: "Brand identity",
    heading: "Build A Bold Brand",
    sub: "Logos, colour systems and social kits that get noticed",
    para: "From the first sketch to the final launch post, we design identities that look sharp on a billboard and on a phone screen.",
    cta: "See our work",
    accent: "#E4572E",
  },
  "sports-ads": {
    client: "Velocity FC",
    eyebrow: "Season opener",
    heading: "Game Day Is Here",
    sub: "Tickets for the home opener are now on sale",
    para: "Bring the noise this Saturday at 7 PM. Grab your seats early, wear your colours and cheer the team from kick-off to the final whistle.",
    cta: "Get tickets",
    accent: "#D7263D",
  },
  magazine: {
    client: "Slow Living Quarterly",
    eyebrow: "Issue 12 · Lifestyle",
    heading: "The Art of Slow Mornings",
    sub: "Simple rituals for calmer, more creative days",
    para: "Inside: a ceramicist's tea routine, five sunlit reading corners and a Sunday bread recipe worth waking up early for.",
    cta: "Read the issue",
    accent: "#7A5C58",
  },
  agency: {
    client: "Grid & Co.",
    eyebrow: "Design agency",
    heading: "Design That Works",
    sub: "Websites and products for modern, minimal brands",
    para: "We design clear interfaces with honest typography and plenty of space, so your product feels simple from the very first click.",
    cta: "View portfolio",
    accent: "#111827",
  },
  "friendly-brand": {
    client: "Doodle Learn",
    eyebrow: "For curious kids",
    heading: "Make Learning Fun",
    sub: "Playful lessons in art, science and storytelling",
    para: "Short, colourful activities that kids love to finish. Parents get weekly progress notes, and kids get a reason to smile.",
    cta: "Try a free lesson",
    accent: "#F59E0B",
  },
  "news-blog": {
    client: "The Daily Brief",
    eyebrow: "Opinion · 6 min read",
    heading: "Why Cities Are Planting Forests on Rooftops",
    sub: "A quiet climate fix is growing above our heads",
    para: "From Chennai to Copenhagen, rooftop forests are cooling buildings, cleaning the air and giving people a reason to look up again.",
    cta: "Continue reading",
    accent: "#1E3A5F",
  },
  "future-tech": {
    client: "Quantum Labs",
    eyebrow: "Research platform",
    heading: "Engineering the Future",
    sub: "Simulation tools for science and space teams",
    para: "Run complex experiments in minutes, visualise results in real time and share findings with your lab from anywhere on Earth.",
    cta: "Request a demo",
    accent: "#06B6D4",
  },
};

export const BRIEF_DIFFICULTY: Record<BriefLevel, DifficultyLevel> = {
  Easy: "beginner",
  Medium: "intermediate",
  Hard: "advanced",
};

const ROLE_LABEL: Record<TextRole, string> = { heading: "Heading", sub: "Subtext", para: "Paragraph" };

function fontStyle(role: TextRole, t: TextStyleChoice): React.CSSProperties {
  const f = PAIRING_FONTS[t.font];
  return {
    fontFamily: PAIRING_FONT_FAMILY[t.font],
    fontSize: t.size,
    fontWeight: role === "heading" ? f.headingWeight : role === "sub" ? f.subWeight : 400,
    lineHeight: t.lineHeight,
    letterSpacing: t.tracking,
    textAlign: t.align,
    textTransform: role === "heading" && f.uppercase ? "uppercase" : undefined,
  };
}

/** Random starting point: wrong fonts, sizes, alignment and spacing, so every check starts red. */
function messyChoice(rule: FontBriefRule, mode: PairingMode): PairingChoice {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const r = (lo: number, hi: number, step = 1) => Math.round((lo + Math.random() * (hi - lo)) / step) * step;
  const wrongHeading = PAIRING_FONT_IDS.filter((id) => PAIRING_FONTS[id].role === "text" && id !== rule.text);
  const wrongBody = PAIRING_FONT_IDS.filter((id) => PAIRING_FONTS[id].role === "display" && id !== rule.display);
  const aligns: TextAlign[] = ["center", "right", "left"];
  if (mode === "basic") {
    // Basic: sizes and spacing are already professional, only the fonts are wrong
    const ideal = idealChoice(rule);
    return {
      heading: { ...ideal.heading, font: pick(wrongHeading) },
      sub: { ...ideal.sub, font: pick(wrongBody) },
      para: { ...ideal.para, font: pick(wrongBody) },
    };
  }
  return {
    heading: { font: pick(wrongHeading), size: r(26, 34), align: pick(["center", "right"] as TextAlign[]), tracking: r(4, 7), lineHeight: r(1.4, 1.7, 0.05), gap: 0 },
    sub: { font: pick(wrongBody), size: r(13, 15), align: pick(aligns), tracking: r(1.5, 3, 0.5), lineHeight: r(0.9, 1.05, 0.05), gap: r(0, 4) },
    para: { font: pick(wrongBody), size: r(21, 25), align: pick(["center", "right"] as TextAlign[]), tracking: r(1, 2, 0.5), lineHeight: r(1.05, 1.2, 0.05), gap: r(48, 64) },
  };
}

// ============================================================================
// The preview page (a corporate landing hero)
// ============================================================================

function PreviewCard({
  copy,
  choice,
  marks,
  selected,
  onSelect,
}: {
  copy: BriefCopy;
  choice: PairingChoice;
  /** Show red/green verdicts on each text block. */
  marks?: PairingScore["fontOk"];
  selected?: TextRole | null;
  onSelect?: (role: TextRole) => void;
}) {
  const body = choice.para.font;
  const block = (role: TextRole, children: React.ReactNode, style: React.CSSProperties) => {
    const ok = marks?.[role];
    const isSel = selected === role;
    return (
      <div
        onClick={onSelect ? () => onSelect(role) : undefined}
        className={`relative ${onSelect ? "cursor-pointer" : ""}`}
        style={{
          ...style,
          outline: isSel ? `3px solid ${BLUE}` : ok === false ? `3px dashed ${RED}` : undefined,
          outlineOffset: 6,
          borderRadius: 2,
        }}
      >
        {marks && (
          <span
            className="absolute -left-[46px] top-0 flex h-[26px] w-[26px] items-center justify-center rounded-full text-[15px] font-black text-white shadow"
            title={ok ? `${ROLE_LABEL[role]} font is right` : `Wrong ${ROLE_LABEL[role].toLowerCase()} font`}
            style={{ background: ok ? GREEN : RED, fontFamily: "system-ui, sans-serif", letterSpacing: 0, textTransform: "none", lineHeight: 1, textAlign: "center" }}
          >
            {ok ? "✓" : "✗"}
          </span>
        )}
        {children}
      </div>
    );
  };

  return (
    <div className="relative overflow-hidden bg-white text-[#0F172A]" style={{ width: CARD_W, height: CARD_H }}>
      {/* Top bar */}
      <div className="absolute left-0 right-0 top-0 flex items-center justify-between border-b border-slate-200 px-16" style={{ height: 76 }}>
        <div className="flex items-center gap-3">
          <span className="inline-block h-7 w-7 rounded-lg" style={{ background: copy.accent }} />
          <span style={{ fontFamily: PAIRING_FONT_FAMILY[body], fontSize: 17, fontWeight: 700 }}>{copy.client}</span>
        </div>
        <div className="flex gap-8 text-slate-500" style={{ fontFamily: PAIRING_FONT_FAMILY[body], fontSize: 14 }}>
          <span>Services</span>
          <span>Work</span>
          <span>About</span>
          <span>Contact</span>
        </div>
      </div>

      {/* Decorative visual on the right */}
      <div className="absolute" style={{ right: 64, top: 128, width: 300, height: 400 }}>
        <div className="absolute inset-0 rounded-[28px]" style={{ background: `linear-gradient(150deg, ${copy.accent}, ${copy.accent}55)` }} />
        <div className="absolute left-8 top-8 h-24 w-24 rounded-full bg-white/25" />
        <div className="absolute bottom-10 right-8 h-32 w-32 rotate-12 rounded-3xl bg-white/20" />
        <div
          className="absolute bottom-8 left-8 rounded-2xl bg-white px-5 py-4 shadow-xl"
          style={{ fontFamily: PAIRING_FONT_FAMILY[body] }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, color: copy.accent }}>98%</div>
          <div style={{ fontSize: 13, color: "#64748B" }}>Client satisfaction</div>
        </div>
      </div>

      {/* Content column */}
      <div className="absolute flex flex-col" style={{ left: 64, top: 128, width: 500 }}>
        <div
          style={{
            fontFamily: PAIRING_FONT_FAMILY[body],
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: copy.accent,
          }}
        >
          {copy.eyebrow}
        </div>
        {block("heading", copy.heading, { ...fontStyle("heading", choice.heading), marginTop: 18 })}
        {block("sub", copy.sub, { ...fontStyle("sub", choice.sub), marginTop: choice.sub.gap, color: "#334155" })}
        {block("para", copy.para, { ...fontStyle("para", choice.para), marginTop: choice.para.gap, color: "#475569", maxWidth: 470 })}
        <div className="flex items-center gap-3" style={{ marginTop: 32, fontFamily: PAIRING_FONT_FAMILY[body] }}>
          <span className="rounded-lg px-5 py-3 text-white" style={{ background: copy.accent, fontSize: 15, fontWeight: 600 }}>
            {copy.cta}
          </span>
          <span className="rounded-lg border border-slate-300 px-5 py-3 text-slate-700" style={{ fontSize: 15, fontWeight: 600 }}>
            Learn more
          </span>
        </div>
      </div>
    </div>
  );
}

function ScaledCard({ scale, title, accent, children }: { scale: number; title?: string; accent?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {title && (
        <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accent ?? "#fff" }}>
          {title}
        </div>
      )}
      <div className="relative overflow-hidden rounded-xl shadow-2xl" style={{ width: CARD_W * scale, height: CARD_H * scale }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Board: one brief
// ============================================================================

function SizeControl({
  label,
  value,
  limits,
  target,
  step = 1,
  unit = "px",
  onChange,
}: {
  label: string;
  value: number;
  limits: Range;
  target: Range;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const ok = value >= target[0] && value <= target[1];
  const clampV = (v: number) => Math.min(limits[1], Math.max(limits[0], Math.round(v / step) * step));
  const fmt = (v: number) => (step < 1 ? v.toFixed(2) : String(Math.round(v)));
  const pct = (v: number) => ((v - limits[0]) / (limits[1] - limits[0])) * 100;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-zinc-300">{label}</span>
        <span className="text-zinc-500">
          target {fmt(target[0])}–{fmt(target[1])}
          {unit}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <button type="button" onClick={() => onChange(clampV(value - step))} className="rounded-md bg-white/10 p-1 text-zinc-200 hover:bg-white/20" aria-label={`Decrease ${label}`}>
          <Minus className="h-3 w-3" />
        </button>
        <div className="relative flex-1">
          {/* Target band behind the slider */}
          <div
            className="pointer-events-none absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#22C55E]/30"
            style={{ left: `${pct(target[0])}%`, width: `${pct(target[1]) - pct(target[0])}%` }}
          />
          <input
            type="range"
            min={limits[0]}
            max={limits[1]}
            step={step}
            value={value}
            onChange={(e) => onChange(clampV(Number(e.target.value)))}
            aria-label={label}
            className="relative w-full accent-[#E7FA8C]"
          />
        </div>
        <button type="button" onClick={() => onChange(clampV(value + step))} className="rounded-md bg-white/10 p-1 text-zinc-200 hover:bg-white/20" aria-label={`Increase ${label}`}>
          <Plus className="h-3 w-3" />
        </button>
        <span className={`w-12 text-right font-mono text-xs font-bold ${ok ? "text-[#22C55E]" : "text-[#FF6B60]"}`}>
          {fmt(value)}
          {unit}
        </span>
      </div>
    </div>
  );
}

const GROUP_TITLE: Record<CheckGroup, string> = { fonts: "Font pairing", sizes: "Sizes & hierarchy", spacing: "Alignment & spacing" };

function PointsPanel({ result, final, onFix }: { result: PairingScore; final: boolean; onFix?: (fix: PairingFix) => void }) {
  const pass = result.score >= FONT_PAIRING_PASS_MARKS;
  return (
    <div className="w-full shrink-0 border-t border-white/10 p-4 text-white xl:w-[250px] xl:overflow-y-auto xl:border-l xl:border-t-0">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{final ? "Final marks" : "Live marks"}</div>
        {!final && <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" title="Updates as you change fonts and sizes" />}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`font-mono text-4xl font-black ${pass ? "text-[#E7FA8C]" : "text-[#F3834E]"}`}>{result.score}</span>
        <span className="text-sm font-bold text-zinc-500">/100</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${result.score}%`, background: pass ? "#E7FA8C" : "#F3834E" }} />
      </div>
      <div className="grid gap-x-6 sm:grid-cols-3 xl:block">
      {(["fonts", "sizes", "spacing"] as CheckGroup[]).filter((g) => result.checks.some((c) => c.group === g)).map((g) => (
        <div key={g} className="mt-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{GROUP_TITLE[g]}</div>
          <ul className="mt-1.5 space-y-2">
            {result.checks
              .filter((c) => c.group === g)
              .map((c) => (
                <li key={c.id} className="flex gap-2 text-[11px]">
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                      c.ok ? "bg-[#22C55E] text-black" : "bg-[#FF3B30] text-white"
                    }`}
                  >
                    {c.ok ? "✓" : "✗"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-zinc-100">{c.label}</span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {c.points}/{c.max}
                      </span>
                    </div>
                    <div className={`leading-snug ${c.ok ? "text-zinc-400" : "text-[#FF8A80]"}`}>{c.detail}</div>
                    {!c.ok && c.fixes && c.fixes.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <Lightbulb className="h-3 w-3 text-[#E7FA8C]" />
                        <span className="text-[10px] text-zinc-400">{c.group === "fonts" && c.id !== "two-fonts" ? "Try:" : "Fix:"}</span>
                        {c.fixes.map((f) => (
                          <button
                            key={f.label}
                            type="button"
                            disabled={!onFix}
                            onClick={() => onFix?.(f)}
                            className="rounded-full border border-[#E7FA8C]/40 bg-[#E7FA8C]/10 px-1.5 py-px text-[10px] font-semibold text-[#E7FA8C] transition enabled:hover:bg-[#E7FA8C]/25 disabled:opacity-60"
                            style={f.patch.font ? { fontFamily: PAIRING_FONT_FAMILY[f.patch.font] } : undefined}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
          </ul>
        </div>
      ))}
      </div>
    </div>
  );
}

function PairingBoard({
  rule,
  mode,
  label,
  onSubmit,
  submitting,
  finished,
}: {
  rule: FontBriefRule;
  mode: PairingMode;
  label: string;
  onSubmit: (choice: PairingChoice, result: PairingScore) => void;
  submitting: boolean;
  finished: boolean;
}) {
  const copy = BRIEF_COPY[rule.slug];
  const history = useUndoable<PairingChoice>(() => messyChoice(rule, mode));
  const { value: choice, set: setChoice, undo, redo, canUndo, canRedo } = history;
  const advanced = mode === "advanced";
  const [role, setRole] = useState<TextRole>("heading");
  const [compare, setCompare] = useState(false);
  const [stage, setStage] = useState({ w: 700, h: 500 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setStage((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compare]);

  const live = useMemo(() => scoreFontPairing(rule, choice, mode), [rule, choice, mode]);
  useUndoKeys(!compare, undo, redo);
  const ideal = useMemo(() => idealChoice(rule), [rule]);
  const scale = Math.max(0.2, Math.min((stage.w - 40) / CARD_W, (stage.h - 40) / CARD_H));
  const compareScale = Math.max(0.15, Math.min((stage.w - 72) / 2 / CARD_W, (stage.h - 60) / CARD_H));

  const patchRole = (r: TextRole, patch: Partial<TextStyleChoice>, mergeKey?: string) =>
    setChoice((c) => ({ ...c, [r]: { ...c[r], ...patch } }), mergeKey);
  const setFont = (font: PairingFontId) => patchRole(role, { font });
  const applyFix = (fix: PairingFix) => {
    patchRole(fix.role, fix.patch);
    setRole(fix.role);
  };

  const submitNow = useCallback(() => {
    setCompare(true);
    onSubmit(choice, live);
  }, [choice, live, onSubmit]);

  const sizeTarget: Record<TextRole, Range> = { heading: rule.headingRange, sub: SUB_RANGE, para: PARA_RANGE };
  const toolBtn = "inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/20";

  return (
    <div className="relative overflow-hidden rounded-[28px] border-4 border-white bg-[#111113] shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:border-zinc-800">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <div className="mr-auto min-w-0 text-[11px] text-zinc-300">
          <span className="font-bold text-white">
            {label} · {copy.client}
          </span>
          <span className="mx-1.5 text-zinc-600">·</span>
          {compare ? (
            "Correct pairing (left) vs your design (right)."
          ) : (
            <>
              Best for: <span className="font-semibold text-[#E7FA8C]">{rule.bestFor}</span>
            </>
          )}
        </div>
        {compare ? (
          !finished &&
          !submitting && (
            <button type="button" onClick={() => setCompare(false)} className={toolBtn}>
              <PenLine className="h-3.5 w-3.5" /> Keep editing
            </button>
          )
        ) : (
          <>
            <button type="button" onClick={undo} disabled={!canUndo} className={`${toolBtn} disabled:opacity-35`} title="Undo (Ctrl+Z)">
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button type="button" onClick={redo} disabled={!canRedo} className={`${toolBtn} disabled:opacity-35`} title="Redo (Ctrl+Shift+Z)">
              <Redo2 className="h-3.5 w-3.5" /> Redo
            </button>
            <button type="button" onClick={() => setChoice(messyChoice(rule, mode))} className={toolBtn} title="Start this brief again">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={submitNow}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F3834E] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" /> {submitting ? "Grading..." : "Submit"}
            </button>
          </>
        )}
      </div>

      <div className="flex flex-col xl:flex-row">
      <div className="flex min-w-0 shrink-0 xl:flex-1" style={{ height: "clamp(480px, calc(100dvh - 190px), 860px)" }}>
        {/* Controls */}
        {!compare && (
          <div className="flex w-[270px] shrink-0 flex-col border-r border-white/10">
            <div className="grid grid-cols-3 gap-1 p-3 pb-2">
              {(["heading", "sub", "para"] as TextRole[]).map((r) => {
                const ok = live.fontOk[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl px-2 py-1.5 text-left transition ${role === r ? "bg-[#E7FA8C] text-[#111113]" : "bg-white/5 text-zinc-200 hover:bg-white/10"}`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: ok ? GREEN : RED }} />
                      {ROLE_LABEL[r]}
                    </span>
                    <span className={`block truncate text-[10px] ${role === r ? "text-zinc-700" : "text-zinc-400"}`}>
                      {PAIRING_FONTS[choice[r].font].name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Choose {ROLE_LABEL[role].toLowerCase()} font
            </div>
            <div className="mt-1.5 flex-1 overflow-y-auto px-3">
              <div className="grid grid-cols-2 gap-1.5 pb-2">
                {PAIRING_FONT_IDS.map((id) => {
                  const f = PAIRING_FONTS[id];
                  const active = choice[role].font === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFont(id)}
                      className={`rounded-lg border px-2 py-1.5 text-left transition ${
                        active ? "border-[#E7FA8C] bg-[#E7FA8C]/10" : "border-white/10 bg-white/[0.03] hover:border-white/30"
                      }`}
                    >
                      <span
                        className="block truncate text-[15px] leading-tight text-white"
                        style={{ fontFamily: PAIRING_FONT_FAMILY[id], fontWeight: f.headingWeight }}
                      >
                        {f.name.replace(" ExtraBold", "")}
                      </span>
                      <span className={`text-[9px] font-bold uppercase tracking-wide ${f.role === "display" ? "text-[#F3834E]" : "text-sky-400"}`}>
                        {f.role === "display" ? "Display" : "Text"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {advanced && (
            <div className="max-h-[48%] space-y-3 overflow-y-auto border-t border-white/10 p-3">
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-300">Alignment</span>
                  <span className="text-zinc-500">corporate: left</span>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {(
                    [
                      ["left", AlignLeft],
                      ["center", AlignCenter],
                      ["right", AlignRight],
                    ] as const
                  ).map(([a, Icon]) => {
                    const on = choice[role].align === a;
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => patchRole(role, { align: a })}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold capitalize transition ${
                          on ? (a === "left" ? "bg-[#22C55E] text-black" : "bg-[#FF3B30] text-white") : "bg-white/5 text-zinc-300 hover:bg-white/10"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {a}
                      </button>
                    );
                  })}
                </div>
              </div>
              <SizeControl
                label={`${ROLE_LABEL[role]} size`}
                value={choice[role].size}
                limits={SIZE_LIMITS[role]}
                target={sizeTarget[role]}
                onChange={(v) => patchRole(role, { size: v }, `${role}-size`)}
              />
              <SizeControl
                label="Letter spacing"
                value={choice[role].tracking}
                limits={TRACKING_LIMITS[role]}
                target={trackingTarget(role, choice[role].font)}
                step={role === "heading" ? 0.5 : 0.1}
                onChange={(v) => patchRole(role, { tracking: v }, `${role}-tracking`)}
              />
              <SizeControl
                label="Line height"
                value={choice[role].lineHeight}
                limits={LINE_HEIGHT_LIMITS}
                target={LINE_HEIGHT_TARGET[role]}
                step={0.05}
                unit=""
                onChange={(v) => patchRole(role, { lineHeight: v }, `${role}-lh`)}
              />
              {role !== "heading" && (
                <SizeControl
                  label={role === "sub" ? "Space after heading" : "Space after subtext"}
                  value={choice[role].gap}
                  limits={GAP_LIMITS}
                  target={GAP_TARGET[role]}
                  onChange={(v) => patchRole(role, { gap: v }, `${role}-gap`)}
                />
              )}
            </div>
            )}
          </div>
        )}

        {/* Stage */}
        <div
          ref={stageRef}
          className="relative flex min-w-0 flex-1 items-center justify-center gap-8 overflow-hidden"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          {compare ? (
            <>
              <ScaledCard scale={compareScale} title="Correct pairing" accent="#E7FA8C">
                <PreviewCard copy={copy} choice={ideal} />
              </ScaledCard>
              <ScaledCard scale={compareScale} title="Your design" accent="#F3834E">
                <PreviewCard copy={copy} choice={choice} marks={live.fontOk} />
              </ScaledCard>
            </>
          ) : (
            <ScaledCard scale={scale}>
              <PreviewCard copy={copy} choice={choice} marks={live.fontOk} selected={role} onSelect={setRole} />
            </ScaledCard>
          )}
        </div>

      </div>
        <PointsPanel result={live} final={compare} onFix={compare ? undefined : applyFix} />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 px-4 py-2 text-[10.5px] text-zinc-400">
        <span>
          Pick <b className="text-zinc-200">1 bold display font</b> for the heading + <b className="text-zinc-200">1 clean text font</b> for subtext and paragraph
        </span>
        <span>
          <b className="text-zinc-200">Click</b> a text block to select it
        </span>
        {advanced ? (
          <span>
            <b className="text-[#22C55E]">Green band</b> on a slider = the right value
          </span>
        ) : (
          <span>
            <b className="text-zinc-200">Basic:</b> sizes are set for you, just pick the right fonts
          </span>
        )}
        <span>
          <b className="text-zinc-200">Ctrl+Z</b> undo · <b className="text-zinc-200">Ctrl+Shift+Z</b> redo
        </span>
        <span>
          <b style={{ color: RED }}>Red</b> = wrong font
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// Start screen: numbered brief cards
// ============================================================================

const LEVEL_TEXT: Record<BriefLevel, string> = { Easy: "text-lime-600", Medium: "text-amber-500", Hard: "text-[#F3834E]" };

const MODE_INFO: Record<PairingMode, { title: string; text: string }> = {
  basic: { title: "Basic · Font pairing only", text: "Sizes are set for you. Pick the right heading and body fonts." },
  advanced: { title: "Advanced · Pairing + sizes + spacing", text: "Pick the fonts, then set size, alignment, letter spacing, line height and gaps." },
};

export function FontBriefPicker({
  onPick,
  scores,
}: {
  onPick: (slug: string, difficulty: DifficultyLevel) => void;
  scores: Record<string, number>;
}) {
  return (
    <div className="space-y-6">
      {(["basic", "advanced"] as PairingMode[]).map((mode) => (
        <section key={mode}>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
            <h3 className={`text-sm font-black ${mode === "basic" ? "text-lime-600" : "text-[#F3834E]"}`}>{MODE_INFO[mode].title}</h3>
            <span className="text-xs text-zinc-500">{MODE_INFO[mode].text}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {FONT_VARIANTS.filter((v) => v.mode === mode).map((v, idx) => {
              const b = FONT_BRIEF_RULES.find((r) => r.slug === v.brief)!;
              const score = scores[v.slug];
              return (
                <button
                  key={v.slug}
                  type="button"
                  onClick={() => onPick(v.slug, BRIEF_DIFFICULTY[v.level])}
                  className="group flex flex-col gap-2 rounded-2xl border-2 border-zinc-200 bg-white p-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#F47A42] hover:shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <div className="relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-xl bg-[#111113] p-3">
                    <span className="font-display text-4xl font-black text-white/90">{String(idx + 1).padStart(2, "0")}</span>
                    <span className="text-[10px] font-medium leading-snug text-zinc-400 line-clamp-2">{b.bestFor}</span>
                    <span className="absolute inset-x-0 bottom-2 flex justify-center opacity-0 transition group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7FA8C] px-3 py-1 text-xs font-bold text-[#111113]">
                        <Play className="h-3.5 w-3.5" /> Play
                      </span>
                    </span>
                    {score !== undefined && (
                      <span className="absolute right-2 top-2 rounded-full bg-[#E7FA8C] px-2 py-0.5 text-[10px] font-bold text-[#111113]">{score}/100 ✓</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-sm font-bold text-zinc-900 dark:text-white">Brief {idx + 1}</span>
                    <span className={`text-[11px] font-semibold ${LEVEL_TEXT[b.level]}`}>{b.level}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ============================================================================
// Game: one brief (picked on the start screen) + submit
// ============================================================================

export function FontPairingGame({ difficulty, onSubmitAttempt, submitting, variant, finished = false }: GameComponentProps) {
  const v = getFontVariant(variant ?? "") ?? FONT_VARIANTS[0];
  const idx = Math.max(0, FONT_BRIEF_RULES.findIndex((b) => b.slug === v.brief));
  const rule = FONT_BRIEF_RULES[idx];
  const label = `${v.mode === "basic" ? "Basic" : "Advanced"} · Brief ${idx + 1}`;

  const handleSubmit = useCallback(
    (choice: PairingChoice, result: PairingScore) => {
      void onSubmitAttempt({
        difficulty,
        brief: rule.slug,
        mode: v.mode,
        briefTitle: label,
        choice,
        clientScore: result.score,
      });
    },
    [difficulty, label, onSubmitAttempt, rule.slug, v.mode],
  );

  return <PairingBoard key={v.slug} rule={rule} mode={v.mode} label={label} onSubmit={handleSubmit} submitting={submitting} finished={finished} />;
}
