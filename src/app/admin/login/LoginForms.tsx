"use client";

import { requestPasswordReset, signIn } from "../_actions/auth";
import { FormAlert, SubmitButton, TextField, useFormAction } from "@/components/forms/fields";

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(signIn);
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextField label="Email" name="email" type="email" required autoComplete="username" />
      <TextField label="Password" name="password" type="password" required autoComplete="current-password" />
      <FormAlert state={state} />
      <SubmitButton className="btn-navy w-full" pending={pending}>Sign in</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const { state, onSubmit, pending } = useFormAction(requestPasswordReset);
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <FormAlert state={state} />
      <SubmitButton className="btn-navy w-full" pending={pending}>Send reset link</SubmitButton>
    </form>
  );
}
