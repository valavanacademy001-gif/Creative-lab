"use client";

import React from "react";
import type { CutoutSceneSpec } from "@/lib/game-engine/bezier-levels";

interface PenCutoutLayerProps {
  stageId: string;
  cutout: CutoutSceneSpec;
  targetPathD: string;
  userPathD: string;
  isCompleted: boolean;
}

/**
 * Renders a Photoshop-style photographic backdrop and lit subject inside the vector track
 * for Intermediate and Advanced image cut-out stages, switching the surrounding backdrop
 * to a transparency checkerboard clipped by the player's own traced path upon completion.
 */
export function PenCutoutLayer({
  stageId,
  cutout,
  targetPathD,
  userPathD,
  isCompleted,
}: PenCutoutLayerProps) {
  const safeId = stageId.replace(/[^a-zA-Z0-9_-]/g, "");
  const backdropGradId = `bg-grad-${safeId}`;
  const subjectGradId = `sub-grad-${safeId}`;
  const targetClipId = `target-clip-${safeId}`;
  const userClipId = `user-clip-${safeId}`;
  const activeClipUrl =
    isCompleted && userPathD ? `url(#${userClipId})` : `url(#${targetClipId})`;

  return (
    <g pointerEvents="none">
      <defs>
        <pattern
          id="psCheckerboard"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect width="16" height="16" fill="#1E1E22" />
          <rect width="8" height="8" fill="#2A2A30" />
          <rect x="8" y="8" width="8" height="8" fill="#2A2A30" />
        </pattern>

        <radialGradient id={backdropGradId} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor={cutout.backdropFrom} stopOpacity="0.92" />
          <stop offset="100%" stopColor={cutout.backdropTo} stopOpacity="0.96" />
        </radialGradient>

        <linearGradient id={subjectGradId} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={cutout.subjectFrom} />
          <stop offset="100%" stopColor={cutout.subjectTo} />
        </linearGradient>

        <clipPath id={targetClipId}>
          <path d={targetPathD} />
        </clipPath>

        {userPathD && (
          <clipPath id={userClipId}>
            <path d={userPathD} />
          </clipPath>
        )}
      </defs>

      {/* Photo Frame Background (solid studio scene while tracing -> checkerboard once cut out) */}
      <rect
        x={108}
        y={32}
        width={424}
        height={356}
        rx={18}
        fill={isCompleted ? "url(#psCheckerboard)" : `url(#${backdropGradId})`}
        stroke="rgba(255,255,255,0.1)"
        strokeWidth={1}
      />

      {/* Atmospheric studio lighting accents inside backdrop before removal */}
      {!isCompleted && (
        <g opacity={0.45}>
          <circle cx={210} cy={110} r={85} fill={cutout.rimColor} opacity={0.12} />
          <circle cx={435} cy={290} r={95} fill={cutout.backdropFrom} opacity={0.22} />
          <line
            x1={124}
            y1={56}
            x2={142}
            y2={56}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
          <line
            x1={124}
            y1={56}
            x2={124}
            y2={74}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
          <line
            x1={516}
            y1={364}
            x2={498}
            y2={364}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
          <line
            x1={516}
            y1={364}
            x2={516}
            y2={346}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={1}
          />
        </g>
      )}

      {/* Clipped Cut-Out Subject Layer (Person or Object Silhouette with Studio Lighting) */}
      <g clipPath={activeClipUrl}>
        <rect
          x={90}
          y={20}
          width={460}
          height={380}
          fill={`url(#${subjectGradId})`}
          opacity={isCompleted ? 1 : 0.72}
        />

        {cutout.mode === "person" ? (
          /* Soft upper hair/head key light + shoulder garment studio rim fill */
          <g opacity={0.55}>
            <ellipse cx={305} cy={130} rx={88} ry={78} fill={cutout.rimColor} opacity={0.24} />
            <ellipse cx={330} cy={295} rx={150} ry={110} fill="#111113" opacity={0.25} />
          </g>
        ) : (
          /* Clean product studio softbox reflection streak */
          <g transform="rotate(-22 320 210)" opacity={0.38}>
            <rect x={250} y={40} width={52} height={360} fill="#FFFFFF" opacity={0.28} />
            <rect x={315} y={40} width={16} height={360} fill={cutout.rimColor} opacity={0.35} />
          </g>
        )}

        {/* Inner rim light edge for crisp figure-ground contrast */}
        <path
          d={targetPathD}
          fill="none"
          stroke={cutout.rimColor}
          strokeWidth={3.2}
          opacity={isCompleted ? 0.85 : 0.45}
        />
      </g>

      {/* Subtle Photo Mode Watermark inside Frame */}
      <text
        x={320}
        y={378}
        textAnchor="middle"
        fill={isCompleted ? "#E7FA8C" : "rgba(255,255,255,0.36)"}
        fontSize={7.5}
        fontWeight={700}
        letterSpacing={1.2}
      >
        {isCompleted
          ? `MASK CUT-OUT COMPLETE · ${cutout.categoryLabel.toUpperCase()}`
          : `${cutout.categoryLabel.toUpperCase()} · TRACE EDGE TO REMOVE BACKGROUND`}
      </text>
    </g>
  );
}
