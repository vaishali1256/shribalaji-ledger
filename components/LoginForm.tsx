"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import type { FormState } from "@/lib/types";
import { Field, FormError, SubmitButton, inputCls } from "./ui";

export function LoginForm() {
  const [state, formAction] = useActionState<FormState, FormData>(login, undefined);

  return (
    <form action={formAction} className="space-y-5">
      <FormError message={state?.error} />
      <Field label="Username or email">
        <input name="identifier" autoComplete="username" required autoFocus className={inputCls} />
      </Field>
      <Field label="Password">
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </Field>
      <SubmitButton className="inline-flex w-full items-center justify-center rounded-full bg-accent py-3 text-[15px] font-medium text-accent-ink transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
        Sign in
      </SubmitButton>
    </form>
  );
}
