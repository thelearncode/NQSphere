"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import type { CourseDraft } from "@/lib/courses/kinds";
import type { SaveResult } from "@/lib/courses/manage-actions";

// The course being written: undo and redo, and a draft that saves itself (docs/base-cursos.md, point 4).

type State = {
  past: CourseDraft[];
  present: CourseDraft;
  future: CourseDraft[];
  /** What was being typed, so that one undo takes a whole phrase and not a letter. */
  tag: string | null;
  at: number;
  /** Goes up on undo and redo: the text editors start again from the course. */
  epoch: number;
};

type Action =
  | { type: "change"; change: (d: CourseDraft) => CourseDraft; tag?: string; at: number }
  | { type: "undo" }
  | { type: "redo" };

function reducer(state: State, action: Action): State {
  if (action.type === "change") {
    const next = action.change(state.present);
    if (next === state.present) return state;
    const same = action.tag !== undefined && action.tag === state.tag && action.at - state.at < 2000;
    return {
      ...state,
      past: same ? state.past : [...state.past, state.present].slice(-80),
      present: next,
      future: [],
      tag: action.tag ?? null,
      at: action.at,
    };
  }
  if (action.type === "undo") {
    const previous = state.past[state.past.length - 1];
    if (!previous) return state;
    return { ...state, past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future], tag: null, epoch: state.epoch + 1 };
  }
  const [next, ...rest] = state.future;
  if (!next) return state;
  return { ...state, past: [...state.past, state.present], present: next, future: rest, tag: null, epoch: state.epoch + 1 };
}

export type Change = (change: (d: CourseDraft) => CourseDraft, tag?: string) => void;

const SAVE_AFTER = 1200;

export function useDraft(
  initial: CourseDraft,
  initialRevision: number,
  save: (draft: CourseDraft, revision: number) => Promise<SaveResult>,
  onSaved: () => void,
) {
  const [state, dispatch] = useReducer(reducer, initial, (present) => ({
    past: [],
    present,
    future: [],
    tag: null,
    at: 0,
    epoch: 0,
  }));
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // What the saving reads: always the last of each, whenever it runs.
  const latest = useRef(initial);
  const savedRef = useRef(initial);
  const revision = useRef(initialRevision);
  const running = useRef<Promise<boolean> | null>(null);
  const calls = useRef({ save, onSaved });
  useLayoutEffect(() => {
    latest.current = state.present;
    calls.current = { save, onSaved };
  });

  /** Saves what is pending, one save at a time. true when the server has the last of it. */
  const flush = useCallback(async (): Promise<boolean> => {
    for (;;) {
      if (running.current) {
        if (!(await running.current)) return false;
        continue;
      }
      const draft = latest.current;
      if (draft === savedRef.current) return true;
      setSaving(true);
      running.current = calls.current
        .save(draft, revision.current)
        .catch((): SaveResult => ({ error: "Could not save. Check your connection." }))
        .then((result) => {
          if (result.error !== undefined) {
            setError(result.error);
            return false;
          }
          revision.current = result.revision;
          savedRef.current = draft;
          setSaved(draft);
          setError(null);
          calls.current.onSaved();
          return true;
        });
      const ok = await running.current;
      running.current = null;
      setSaving(false);
      if (!ok) return false;
    }
  }, []);

  useEffect(() => {
    if (state.present === savedRef.current) return;
    const timer = setTimeout(() => void flush(), SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [state.present, flush]);

  // Leaving (Next keeps the page hidden) saves; closing the tab with something pending asks first.
  useEffect(() => () => void flush(), [flush]);
  const dirty = state.present !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = useCallback<Change>((fn, tag) => dispatch({ type: "change", change: fn, tag, at: Date.now() }), []);

  return {
    draft: state.present,
    epoch: state.epoch,
    change,
    undo: () => dispatch({ type: "undo" }),
    redo: () => dispatch({ type: "redo" }),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    status: error ? "error" : saving ? "saving" : dirty ? "unsaved" : "saved",
    dirty,
    error,
    flush,
    revision,
  } as const;
}
