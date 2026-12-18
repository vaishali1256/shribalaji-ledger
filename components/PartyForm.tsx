"use client";

import { useActionState, useEffect } from "react";
import { saveParty } from "@/app/actions";
import type { FormState } from "@/lib/types";
import { Field, FormError, SubmitButton, inputCls } from "./ui";

export function PartyForm({
  party,
  onDone,
}: {
  party?: { id: string; name: string; phone: string | null };
  onDone: () => void;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(saveParty, undefined);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-5">
      <FormError message={state?.error} />
      {party && <input type="hidden" name="id" value={party.id} />}
      <Field label="Name" error={state?.fieldErrors?.name}>
        <input name="name" required autoFocus defaultValue={party?.name} className={inputCls} placeholder="e.g. Sharma Traders" />
      </Field>
      <Field label="Phone (optional)" error={state?.fieldErrors?.phone}>
        <input name="phone" type="tel" defaultValue={party?.phone ?? ""} className={inputCls} placeholder="+91 98765 43210" />
      </Field>
      <div className="flex justify-end pt-1">
        <SubmitButton>{party ? "Save changes" : "Add party"}</SubmitButton>
      </div>
    </form>
  );
}
