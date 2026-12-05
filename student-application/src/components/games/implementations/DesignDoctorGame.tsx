"use client";

import React, { useState } from "react";
import { Stethoscope } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { DESIGN_DOCTOR_FLAWS } from "@/lib/game-engine/scoring";
import { Button } from "@/components/ui/DesignSystem";

export function DesignDoctorGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [selectedFlaws, setSelectedFlaws] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState("");
  const [redesignConcept, setRedesignConcept] = useState("");

  function toggleFlaw(id: string) {
    setSelectedFlaws((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({
      selectedFlaws,
      diagnosis,
      redesignConcept,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Intentionally flawed design specimen */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-600">
          Patient Specimen: &ldquo;Summer Design Workshop Poster&rdquo;
        </div>
        <div
          className="mx-auto max-w-md overflow-hidden rounded-xl border border-slate-300 p-2"
          style={{ backgroundColor: "#FEF08A" }}
        >
          <div className="flex flex-col gap-0.5 text-center">
            <div className="font-serif text-sm italic text-yellow-200 bg-yellow-400 px-1">
              valavan creative summer event 2026 come join us
            </div>
            <div className="font-mono text-xs text-lime-200 bg-amber-300 px-1">
              LEARN STUFF DO THINGS SATURDAY 10AM ROOM 4B BRING LAPTOP OR NOTEBOOK OR WATER
            </div>
            <div className="flex items-center justify-between text-[10px] text-amber-400">
              <span className="font-serif">FREE ENTRY*</span>
              <span className="font-mono underline">register maybe here -&gt; bit.ly/xyz</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          1. Diagnose all visual & communication problems (select at least 2)
        </div>
        <div className="space-y-2">
          {DESIGN_DOCTOR_FLAWS.map((flaw) => {
            const checked = selectedFlaws.includes(flaw.id);
            return (
              <label
                key={flaw.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
                  checked
                    ? "border-[#F47A42] bg-[#F47A42]/10"
                    : "border-zinc-200 dark:border-zinc-700"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleFlaw(flaw.id)}
                  className="h-4 w-4 accent-[#F47A42]"
                />
                <span>{flaw.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            2. Why is this design ineffective? (Min 30 chars)
          </label>
          <textarea
            required
            minLength={30}
            rows={4}
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="Explain how contrast, spacing, and typography hurt reader comprehension..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            3. Prescribe a better concept (Min 30 chars)
          </label>
          <textarea
            required
            minLength={30}
            rows={4}
            value={redesignConcept}
            onChange={(e) => setRedesignConcept(e.target.value)}
            placeholder="Describe your layout hierarchy, colour palette, and clear call-to-action..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={submitting}
          disabled={selectedFlaws.length < 2}
          size="lg"
        >
          <Stethoscope className="h-4 w-4" /> Submit Diagnosis & Prescription
        </Button>
      </div>
    </form>
  );
}
