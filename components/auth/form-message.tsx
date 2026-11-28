"use client";

import { useEffect, useRef } from "react";

import { toast } from "@/components/base/toast/toast";
import type { ActionResult } from "@/lib/errors";

export function FormMessage({
  state,
  toastSuccess = false,
}: {
  state?: ActionResult<unknown>;
  toastSuccess?: boolean;
}) {
  const lastState = useRef<ActionResult<unknown> | undefined>(undefined);

  useEffect(() => {
    if (toastSuccess && state?.ok && state.message && lastState.current !== state) {
      toast.success(state.message);
    }
    lastState.current = state;
  }, [state, toastSuccess]);

  if (!state || !state.message) return null;

  if (state.ok) {
    if (toastSuccess) return null;
    return (
      <p
        role="status"
        className="rounded-xl border border-status-lime-text/20 bg-status-lime-background px-3 py-2 text-caption-1-medium leading-relaxed text-status-lime-text"
      >
        {state.message}
      </p>
    );
  }

  return (
    <p
      role="alert"
      className="rounded-xl border border-status-rose-text/20 bg-status-rose-background px-3 py-2 text-caption-1-medium leading-relaxed text-status-rose-text"
    >
      {state.message}
    </p>
  );
}
