"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";

/**
 * Runs a server action from a screen: `pending` while it runs, `error` with its message if it fails, `onOk` if it works.
 * Used instead of <form action> because React empties a form after every try, also when there is an error to fix.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionResult>, onOk?: (message: string) => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error !== undefined) setError(result.error);
      else onOk?.(result.ok);
    });
  }

  return { pending, error, setError, run };
}
