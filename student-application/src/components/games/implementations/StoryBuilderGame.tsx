"use client";

import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Mic, Square } from "lucide-react";
import type { GameComponentProps } from "@/lib/game-engine/types";
import { Button } from "@/components/ui/DesignSystem";

interface StoryCard {
  id: string;
  title: string;
  caption: string;
  accent: string;
  glyph: string;
}

const CARD_DECK: StoryCard[] = [
  { id: "c1", title: "The Brass Key", caption: "Found inside a rainwater puddle", accent: "#F59E0B", glyph: "🗝️" },
  { id: "c2", title: "Rooftop Observatory", caption: "A telescope aimed at the street", accent: "#4F46E5", glyph: "🔭" },
  { id: "c3", title: "Paper Lantern Train", caption: "Departs only at midnight", accent: "#10B981", glyph: "🏮" },
];

export function StoryBuilderGame({ onSubmitAttempt, submitting }: GameComponentProps) {
  const [cards, setCards] = useState<StoryCard[]>(CARD_DECK);
  const [storyText, setStoryText] = useState("");
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  function moveCard(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= cards.length) return;
    setCards((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function toggleRecording() {
    setAudioError(null);
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setAudioError("Microphone unavailable or permission denied. Text story submission still works!");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmitAttempt({
      orderedCards: cards.map((c) => c.id),
      storyText,
      hasAudioNote: Boolean(audioUrl),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <div className="mb-2 text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          1. Arrange the 3 Visual Story Cards in your narrative order
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((card, idx) => (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>SCENE {idx + 1}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: card.accent }}
                  />
                </div>
                <div className="my-4 text-center text-4xl">{card.glyph}</div>
                <div className="text-center font-bold">{card.title}</div>
                <div className="mt-1 text-center text-xs text-slate-500">{card.caption}</div>
              </div>

              <div className="mt-4 flex justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={idx === 0}
                  onClick={() => moveCard(idx, -1)}
                  aria-label="Move card earlier"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={idx === cards.length - 1}
                  onClick={() => moveCard(idx, 1)}
                  aria-label="Move card later"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
          2. Write your connected story (Min 60 characters)
        </label>
        <textarea
          required
          minLength={60}
          rows={5}
          value={storyText}
          onChange={(e) => setStoryText(e.target.value)}
          placeholder="Connect Scene 1 -> Scene 2 -> Scene 3 into one vivid narrative..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-white">Optional Audio Pitch:</span>{" "}
          Narrate your story aloud for bonus creative expression.
          {audioError && <div className="mt-1 text-rose-600">{audioError}</div>}
        </div>
        <div className="flex items-center gap-3">
          {audioUrl && <audio controls src={audioUrl} className="h-8" />}
          <Button
            type="button"
            variant={recording ? "danger" : "outline"}
            size="sm"
            onClick={toggleRecording}
          >
            {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {recording ? "Stop Recording" : "Record Voice Note"}
          </Button>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={submitting} size="lg">
          <BookOpen className="h-4 w-4" /> Submit Visual Story
        </Button>
      </div>
    </form>
  );
}
