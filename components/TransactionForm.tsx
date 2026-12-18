"use client";

import { useActionState, useEffect, useState } from "react";
import { saveTransaction } from "@/app/actions";
import { formatMoney, parseGstRate, parseMoney, splitGst } from "@/lib/money";
import type { FormState } from "@/lib/types";
import { Field, FormError, SubmitButton, inputCls } from "./ui";

export type EntryDraft = {
  id: string;
  txnDate: string;
  particulars: string;
  cbFolio: string | null;
  side: "debit" | "credit";
  gstRate: number | null;
  /** Amount before GST, formatted for the input. */
  amount: string;
};

const segment = (active: boolean) =>
  `flex-1 cursor-pointer rounded-full py-2 text-center text-[14px] font-medium transition ${
    active ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"
  }`;

export function TransactionForm({
  partyId,
  entry,
  today,
  onDone,
}: {
  partyId: string;
  entry?: EntryDraft;
  today: string;
  onDone: () => void;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(saveTransaction, undefined);
  const [side, setSide] = useState<"debit" | "credit">(entry?.side ?? "debit");
  const [isGst, setIsGst] = useState(entry ? entry.gstRate !== null : false);
  const [amount, setAmount] = useState(entry?.amount ?? "");
  const [gst, setGst] = useState(entry?.gstRate != null ? String(entry.gstRate) : "18");

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  // Live preview of the posted total so the GST maths is visible before saving.
  const base = parseMoney(amount);
  const rate = isGst ? parseGstRate(gst) : null;
  const preview = base !== null && (!isGst || rate !== null) ? splitGst(base, rate) : null;

  return (
    <form action={formAction} className="space-y-5">
      <FormError message={state?.error} />
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <input type="hidden" name="partyId" value={partyId} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date" error={state?.fieldErrors?.txnDate}>
          <input name="txnDate" type="date" required defaultValue={entry?.txnDate ?? today} className={inputCls} />
        </Field>
        <Field label="C.B. Folio (optional)" error={state?.fieldErrors?.cbFolio}>
          <input name="cbFolio" defaultValue={entry?.cbFolio ?? ""} className={inputCls} placeholder="e.g. 45" />
        </Field>
      </div>

      <Field label="Particulars" error={state?.fieldErrors?.particulars}>
        <input
          name="particulars"
          required
          autoFocus={!entry}
          defaultValue={entry?.particulars ?? ""}
          className={inputCls}
          placeholder="What is this entry for?"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">Dr. / Cr.</span>
          <div role="radiogroup" className="flex rounded-full bg-surface-2 p-1">
            {(["debit", "credit"] as const).map((s) => (
              <label key={s} className={segment(side === s)}>
                <input
                  type="radio"
                  name="side"
                  value={s}
                  checked={side === s}
                  onChange={() => setSide(s)}
                  className="sr-only"
                />
                {s === "debit" ? "Debit (Dr.)" : "Credit (Cr.)"}
              </label>
            ))}
          </div>
          {state?.fieldErrors?.side && <span className="mt-1.5 block text-[13px] text-danger">{state.fieldErrors.side}</span>}
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">Type</span>
          <div role="radiogroup" className="flex rounded-full bg-surface-2 p-1">
            {(["cash", "gst"] as const).map((t) => (
              <label key={t} className={segment((t === "gst") === isGst)}>
                <input
                  type="radio"
                  name="entryType"
                  value={t}
                  checked={(t === "gst") === isGst}
                  onChange={() => setIsGst(t === "gst")}
                  className="sr-only"
                />
                {t === "cash" ? "Cash" : "GST"}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className={`grid gap-5 ${isGst ? "sm:grid-cols-2" : ""}`}>
        <Field label="Amount" error={state?.fieldErrors?.amount}>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted">₹</span>
            <input
              name="amount"
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${inputCls} pl-8 tabular`}
              placeholder="0.00"
            />
          </div>
        </Field>
        {isGst && (
          <Field label="GST %" error={state?.fieldErrors?.gstRate}>
            <div className="relative">
              <input
                name="gstRate"
                inputMode="decimal"
                value={gst}
                onChange={(e) => setGst(e.target.value)}
                className={`${inputCls} pr-8 tabular`}
                placeholder="18"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[15px] text-muted">%</span>
            </div>
          </Field>
        )}
      </div>

      {preview && (
        <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-3 text-[14px]">
          <span className="text-muted">
            {isGst ? `GST ${formatMoney(preview.gst)} added` : "No GST"}
          </span>
          <span className="font-semibold tabular">Total {formatMoney(preview.total)}</span>
        </div>
      )}

      <div className="flex justify-end pt-1">
        <SubmitButton>{entry ? "Save changes" : "Add entry"}</SubmitButton>
      </div>
    </form>
  );
}
