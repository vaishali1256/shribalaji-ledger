"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/lib/types";
import { FormError } from "./ui";

/** Two-step delete: the first click asks for confirmation. */
export function DeleteButton({
  label,
  question,
  action,
  onDone,
}: {
  label: string;
  question: string;
  action: () => Promise<FormState>;
  onDone?: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      const res = await action();
      if (res?.error) setError(res.error);
      else onDone?.();
    });

  return (
    <div>
      <FormError message={error} />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[14px] text-muted">{question}</span>
          <button
            type="button"
            onClick={run}
            disabled={pending}
            className="rounded-full bg-danger px-4 py-2 text-[14px] font-medium text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {pending ? "Deleting…" : "Yes, delete"}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="text-[14px] font-medium text-accent">
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-[14px] font-medium text-danger">
          {label}
        </button>
      )}
    </div>
  );
}
