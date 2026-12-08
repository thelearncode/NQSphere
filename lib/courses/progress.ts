"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { CourseProgress } from "./progress-data";

// The progress of the course being read, kept on screen and saved a moment later (docs/base-cursos.md, build step 3).
// Without `save` nothing is kept: the preview of the editor, and reading again a course already completed.

export { NO_PROGRESS, withId, type CourseProgress } from "./progress-data";

export type UpdateProgress = (change: (now: CourseProgress) => CourseProgress) => void;

export type SaveProgress = (
  progress: CourseProgress,
) => Promise<{ certificate: string | null; error?: undefined } | { error: string }>;

const OFFLINE = "Your progress could not be saved. Check your connection.";

function createStore(initial: CourseProgress, save: SaveProgress | undefined) {
  let progress = initial;
  let error: string | null = null;
  let certificate: string | null = null;
  let state: { progress: CourseProgress; error: string | null; certificate: string | null } = { progress, error, certificate };
  let dirty = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<boolean> = Promise.resolve(true);
  const listeners = new Set<() => void>();
  const emit = () => {
    state = { progress, error, certificate };
    listeners.forEach((l) => l());
  };

  /** Saves what is waiting, one save after another. false: it could not. */
  const flush = (): Promise<boolean> => {
    clearTimeout(timer);
    chain = chain.then(async () => {
      if (!save || !dirty) return true;
      dirty = false;
      try {
        const result = await save(progress);
        if (result.error === undefined) {
          error = null;
          certificate = result.certificate ?? certificate;
          emit();
          return true;
        }
        error = result.error;
      } catch {
        error = OFFLINE;
      }
      dirty = true;
      emit();
      return false;
    });
    return chain;
  };

  return {
    flush,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => state,
    update: ((change) => {
      const next = change(progress);
      if (JSON.stringify(next) === JSON.stringify(progress)) return;
      progress = next;
      emit();
      if (!save) return;
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    }) as UpdateProgress,
  };
}

export function useCourseProgress(initial: CourseProgress, save?: SaveProgress) {
  const [store] = useState(() => createStore(initial, save));
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  // The blocks are drawn in the browser only.
  const ready = useSyncExternalStore(
    store.subscribe,
    () => true,
    () => false,
  );

  // Leaving the page or hiding it: what is waiting is saved now.
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === "hidden") void store.flush();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      void store.flush();
    };
  }, [store]);

  return { ...state, ready, update: store.update, flush: store.flush };
}
