"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  buildDrawnSvgPath,
  computeBezierDemoFrame,
  type BezierStageSpec,
  type ModifierGuideKey,
} from "@/lib/game-engine/bezier-levels";

interface PenDemoOverlayProps {
  stage: BezierStageSpec;
  runKey: number;
  viewW: number;
  onComplete: () => void;
  onModifierChange: (mod: ModifierGuideKey | null, badgeText: string | null) => void;
}

/**
 * Isolated 60fps SVG tutorial walkthrough overlay so animation ticks do not re-render
 * the surrounding Pen Tool game workspace or stage pills.
 */
export function PenDemoOverlay({
  stage,
  runKey,
  viewW,
  onComplete,
  onModifierChange,
}: PenDemoOverlayProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();
    let prevMod: ModifierGuideKey | null = null;
    let prevBadge: string | null = null;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const frame = computeBezierDemoFrame(stage, elapsed);
      setElapsedMs(elapsed);

      if (frame.activeModifier !== prevMod || frame.badgeText !== prevBadge) {
        prevMod = frame.activeModifier;
        prevBadge = frame.badgeText;
        onModifierChange(frame.activeModifier, frame.badgeText);
      }

      if (frame.done) {
        onModifierChange(null, null);
        onComplete();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      onModifierChange(null, null);
    };
  }, [stage, runKey, onComplete, onModifierChange]);

  const frame = useMemo(
    () => computeBezierDemoFrame(stage, elapsedMs),
    [stage, elapsedMs],
  );

  const demoPathD = useMemo(
    () =>
      !frame.done && frame.demoNodes.length > 0
        ? buildDrawnSvgPath(frame.demoNodes, frame.demoClosed)
        : "",
    [frame.done, frame.demoNodes, frame.demoClosed],
  );

  const rubberBandD = useMemo(() => {
    if (!frame.rubberBandTarget || frame.demoNodes.length === 0) return "";
    const last = frame.demoNodes[frame.demoNodes.length - 1];
    const c1 = last.outHandle ?? { x: last.x, y: last.y };
    const t = frame.rubberBandTarget;
    return `M ${last.x.toFixed(1)} ${last.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${t.x.toFixed(1)} ${t.y.toFixed(1)}, ${t.x.toFixed(1)} ${t.y.toFixed(1)}`;
  }, [frame.rubberBandTarget, frame.demoNodes]);

  if (frame.done) return null;

  const pillW = frame.badgeText
    ? Math.max(48, frame.badgeText.length * 4.3 + 10)
    : 0;
  const flipLeft = frame.nibPos.x + 15 + pillW > viewW - 8;
  const pillX = flipLeft ? -pillW - 6 : 15;
  const pillY = frame.nibPos.y < 24 ? 14 : -11;

  return (
    <g pointerEvents="none">
      {/* Finalized & active demo contour */}
      {demoPathD && (
        <path
          d={demoPathD}
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Silky live rubber-band curve gliding toward next anchor */}
      {rubberBandD && (
        <path
          d={rubberBandD}
          fill="none"
          stroke="rgba(231,250,140,0.65)"
          strokeWidth={1.3}
          strokeDasharray="4 4"
        />
      )}

      {/* Anchor click expanding ripple */}
      {frame.clickRipplePt && frame.clickRippleProgress > 0 && (
        <circle
          cx={frame.clickRipplePt.x}
          cy={frame.clickRipplePt.y}
          r={4 + frame.clickRippleProgress * 11}
          fill="none"
          stroke="#E7FA8C"
          strokeWidth={1.4}
          strokeOpacity={Math.max(0, 1 - frame.clickRippleProgress)}
        />
      )}

      {/* Demo anchors & tangent handle arms */}
      {frame.demoNodes.map((dn, idx) => (
        <g key={`demo-node-${idx}`}>
          {dn.inHandle && (
            <>
              <line
                x1={dn.x}
                y1={dn.y}
                x2={dn.inHandle.x}
                y2={dn.inHandle.y}
                stroke="rgba(255,255,255,0.82)"
                strokeWidth={1.1}
              />
              <circle cx={dn.inHandle.x} cy={dn.inHandle.y} r={2.4} fill="#FFFFFF" />
            </>
          )}
          {dn.outHandle && (
            <>
              <line
                x1={dn.x}
                y1={dn.y}
                x2={dn.outHandle.x}
                y2={dn.outHandle.y}
                stroke="rgba(255,255,255,0.82)"
                strokeWidth={1.1}
              />
              <circle cx={dn.outHandle.x} cy={dn.outHandle.y} r={2.4} fill="#FFFFFF" />
            </>
          )}
          {idx === 0 && (
            <circle
              cx={dn.x}
              cy={dn.y}
              r={9}
              fill="rgba(231,250,140,0.16)"
              stroke="#E7FA8C"
              strokeWidth={1.1}
            />
          )}
          <rect
            x={dn.x - 2.7}
            y={dn.y - 2.7}
            width={5.4}
            height={5.4}
            fill="#FFFFFF"
          />
        </g>
      ))}

      {/* Animated Photoshop Pen Nib */}
      <g transform={`translate(${frame.nibPos.x}, ${frame.nibPos.y})`}>
        <path
          d="M 0 0 L 4 13 L 9.5 14.5 L 14.5 9.5 L 13 4 Z"
          fill="#FFFFFF"
          stroke="#111113"
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <line x1={0.8} y1={0.8} x2={8} y2={8} stroke="#111113" strokeWidth={1.1} />
        <circle cx={8.2} cy={8.2} r={1.3} fill="#111113" />
        <path
          d="M 9.5 14.5 L 14.5 9.5 L 17.5 12.5 L 12.5 17.5 Z"
          fill="#E7FA8C"
          stroke="#111113"
          strokeWidth={1}
        />
        {frame.badgeText && (
          <g transform={`translate(${pillX}, ${pillY})`}>
            <rect
              x={0}
              y={0}
              width={pillW}
              height={12.5}
              rx={6.25}
              fill="#111113"
              stroke={frame.activeModifier === "alt" ? "#F3834E" : "#E7FA8C"}
              strokeWidth={0.9}
            />
            <text
              x={pillW / 2}
              y={8.4}
              textAnchor="middle"
              fill={frame.activeModifier === "alt" ? "#F3834E" : "#E7FA8C"}
              fontSize={6.2}
              fontWeight={800}
            >
              {frame.badgeText}
            </text>
          </g>
        )}
      </g>
    </g>
  );
}
