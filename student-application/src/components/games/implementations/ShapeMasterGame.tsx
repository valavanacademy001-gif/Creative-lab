"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eraser, PenTool, Plus, RotateCcw, Shapes } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { Button } from "@/components/ui/DesignSystem";

interface PlacedShape {
  kind: "circle" | "triangle" | "rect" | "diamond" | "arc";
  x: number;
  y: number;
  size: number;
  rotation: number;
  color: string;
}

const SHAPE_COLORS = ["#4F46E5", "#0EA5E9", "#F59E0B", "#10B981", "#EC4899", "#0F172A"];

function randomShape(): PlacedShape {
  const kinds: PlacedShape["kind"][] = ["circle", "triangle", "rect", "diamond", "arc"];
  return {
    kind: kinds[Math.floor(Math.random() * kinds.length)],
    x: 110 + Math.floor(Math.random() * 360),
    y: 90 + Math.floor(Math.random() * 190),
    size: 42 + Math.floor(Math.random() * 34),
    rotation: Math.floor(Math.random() * 360),
    color: SHAPE_COLORS[Math.floor(Math.random() * 5)],
  };
}

function drawShapeOnCtx(ctx: CanvasRenderingContext2D, s: PlacedShape) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate((s.rotation * Math.PI) / 180);
  ctx.strokeStyle = s.color;
  ctx.fillStyle = `${s.color}22`;
  ctx.lineWidth = 3;

  const r = s.size / 2;
  ctx.beginPath();
  if (s.kind === "circle") {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (s.kind === "rect") {
    ctx.rect(-r, -r * 0.75, s.size, s.size * 0.75);
  } else if (s.kind === "triangle") {
    ctx.moveTo(0, -r);
    ctx.lineTo(r, r);
    ctx.lineTo(-r, r);
    ctx.closePath();
  } else if (s.kind === "diamond") {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.8, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.8, 0);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 1.25);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function ShapeMasterGame({
  difficulty,
  onSubmitAttempt,
  submitting,
}: GameComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shapes, setShapes] = useState<PlacedShape[]>(() => {
    const initialCount = difficulty === "advanced" ? 3 : 2;
    return Array.from({ length: initialCount }, () => randomShape());
  });
  const [brushColor, setBrushColor] = useState("#0F172A");
  const [erasing, setErasing] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [conceptTitle, setConceptTitle] = useState("");
  const [explanation, setExplanation] = useState("");
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    shapes.forEach((s) => drawShapeOnCtx(ctx, s));
  }, [shapes]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrawing(true);
    lastPos.current = getPoint(e);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing || !lastPos.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = erasing ? "#FFFFFF" : brushColor;
    ctx.lineWidth = erasing ? 18 : 3.5;
    ctx.lineCap = "round";
    ctx.stroke();
    lastPos.current = pt;
  }

  function onPointerUp() {
    setDrawing(false);
    lastPos.current = null;
  }

  function regenerateShapes() {
    const count = difficulty === "advanced" ? 3 : 2;
    setShapes(Array.from({ length: count }, () => randomShape()));
  }

  function addExtraShape() {
    if (shapes.length >= 6) return;
    setShapes((prev) => [...prev, randomShape()]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const dataUrl = canvasRef.current?.toDataURL("image/png") ?? "";
    await onSubmitAttempt({
      conceptTitle,
      explanation,
      shapeCount: shapes.length,
      drawingDataUrl: dataUrl,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addExtraShape}>
            <Plus className="h-3.5 w-3.5" /> Combine Shape ({shapes.length}/6)
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={regenerateShapes}>
            <RotateCcw className="h-3.5 w-3.5" /> New Random Shapes
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {SHAPE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setErasing(false);
                setBrushColor(c);
              }}
              aria-label={`Select colour ${c}`}
              className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                !erasing && brushColor === c ? "border-[#F47A42] scale-110" : "border-zinc-300"
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <Button
            type="button"
            variant={erasing ? "primary" : "outline"}
            size="sm"
            onClick={() => setErasing((v) => !v)}
          >
            {erasing ? <Eraser className="h-3.5 w-3.5" /> : <PenTool className="h-3.5 w-3.5" />}
            {erasing ? "Eraser" : "Pen"}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700 bg-white">
        <canvas
          ref={canvasRef}
          width={600}
          height={360}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="h-auto w-full touch-none cursor-crosshair"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            What did these shapes become?
          </label>
          <input
            type="text"
            required
            minLength={3}
            value={conceptTitle}
            onChange={(e) => setConceptTitle(e.target.value)}
            placeholder="e.g., Solar-Powered Owl Drone"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            Explain your concept
          </label>
          <input
            type="text"
            required
            minLength={15}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="How do the combined shapes work together?"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={submitting} size="lg">
          <Shapes className="h-4 w-4" /> Submit Shape Creation
        </Button>
      </div>
    </form>
  );
}
