"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-xl border border-hairline bg-surface-2 px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-accent focus:ring-4 focus:ring-accent/15";

export const primaryBtn =
  "inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-[15px] font-medium text-accent-ink transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50";

export const secondaryBtn =
  "inline-flex items-center justify-center rounded-full bg-surface-2 px-4 py-2 text-[14px] font-medium text-ink transition hover:brightness-95 active:scale-[0.98]";

export function Field({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-[13px] text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[13px] text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function SubmitButton({ children, className = primaryBtn }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mb-4 rounded-xl bg-danger/10 px-3.5 py-2.5 text-[14px] text-danger">{message}</p>;
}
