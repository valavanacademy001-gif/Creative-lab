"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

const LIMIT = 100;
/** Changes with the same key inside this window merge into one undo step (e.g. dragging a slider). */
const MERGE_MS = 700;

/**
 * State with undo/redo. `set(next, mergeKey?)`: pass a mergeKey for rapid repeated changes
 * (slider drags) so they become one step instead of fifty.
 */
export function useUndoable<T>(initial: T | (() => T)) {
  const [h, setH] = useState<History<T>>(() => ({
    past: [],
    present: typeof initial === "function" ? (initial as () => T)() : initial,
    future: [],
  }));
  const last = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });

  const set = useCallback((next: T | ((prev: T) => T), mergeKey?: string) => {
    const now = Date.now();
    const merge = !!mergeKey && last.current.key === mergeKey && now - last.current.at < MERGE_MS;
    last.current = { key: mergeKey ?? null, at: now };
    setH((s) => {
      const value = typeof next === "function" ? (next as (p: T) => T)(s.present) : next;
      if (Object.is(value, s.present)) return s;
      if (merge) return { ...s, present: value, future: [] };
      return { past: [...s.past, s.present].slice(-LIMIT), present: value, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current.key = null;
    setH((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, []);

  const redo = useCallback(() => {
    last.current.key = null;
    setH((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return { value: h.present, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}

/** Ctrl/Cmd+Z = undo, Ctrl+Shift+Z or Ctrl+Y = redo, while `enabled`. Ignores typing in inputs. */
export function useUndoKeys(enabled: boolean, undo: () => void, redo: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && (t as HTMLInputElement).type === "text") || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, undo, redo]);
}
