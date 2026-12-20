"use client";

import type { Kind } from "@/lib/educator-log/types";

/** What opens the Log panel with something already chosen: from her file ("Call"), or from a visit later. */
export type LogOpen = { educatorId?: string; educatorName?: string; kind?: Kind | "task" };

export const LOG_EVENT = "nq-log-open";

export function openLog(detail: LogOpen = {}) {
  window.dispatchEvent(new CustomEvent<LogOpen>(LOG_EVENT, { detail }));
}
