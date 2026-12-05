"use client";

import React from "react";

interface SkillPoint {
  skill: string;
  score: number;
}

const SHORT_LABELS: Record<string, string> = {
  observation: "Observation",
  imagination: "Imagination",
  visual_thinking: "Visual Thinking",
  problem_solving: "Problem Solving",
  originality: "Originality",
  creative_confidence: "Confidence",
};

export function CreativityRadarChart({ skills }: { skills: SkillPoint[] }) {
  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 98;
  const count = skills.length || 6;

  function pointAt(index: number, pct: number) {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  }

  const rings = [25, 50, 75, 100];
  const dataPoints = skills.map((s, idx) => pointAt(idx, s.score));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-64 w-64 sm:h-72 sm:w-72"
        role="img"
        aria-label="6-axis creativity skill radar chart"
      >
        {rings.map((ring) => {
          const pts = Array.from({ length: count }, (_, idx) => {
            const p = pointAt(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(" ");
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="currentColor"
              className="text-zinc-200 dark:text-zinc-800"
              strokeWidth="1"
            />
          );
        })}

        {skills.map((_, idx) => {
          const outer = pointAt(idx, 100);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="currentColor"
              className="text-zinc-200 dark:text-zinc-800"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonStr}
          fill="rgba(244, 122, 66, 0.22)"
          stroke="#F47A42"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {skills.map((s, idx) => {
          const pt = dataPoints[idx];
          const labelPt = pointAt(idx, 122);
          return (
            <g key={s.skill}>
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#111113" stroke="#DCF966" strokeWidth="2" />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-zinc-700 dark:fill-zinc-300 text-[10px] font-semibold"
              >
                {SHORT_LABELS[s.skill] || s.skill}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
