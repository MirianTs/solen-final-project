"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { changePassword, type PasswordState } from "@/app/admin/actions/account";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-rules";

export function PasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  const formRef = useRef<HTMLFormElement>(null);
  const errorId = state.error ? "password-error" : undefined;

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast.success("პაროლი შეიცვალა");
    }
  }, [state.ok, state.at]);

  return (
    <form ref={formRef} action={action} className="flex max-w-md flex-col gap-4" noValidate>
      {/* Lets password managers save the new password under the right account. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />

      {state.error && (
        <p id="password-error" role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.error}
        </p>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">მიმდინარე პაროლი</span>
        <input
          name="current"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={errorId}
          aria-invalid={state.error ? true : undefined}
          className="admin-input"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">ახალი პაროლი</span>
        <input
          name="next"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          aria-describedby={errorId ? `password-hint ${errorId}` : "password-hint"}
          aria-invalid={state.error ? true : undefined}
          className="admin-input"
        />
        <span id="password-hint" className="text-xs text-muted">
          მინიმუმ {PASSWORD_MIN_LENGTH} სიმბოლო
        </span>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">გაიმეორეთ ახალი პაროლი</span>
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          maxLength={PASSWORD_MAX_LENGTH}
          aria-describedby={errorId}
          aria-invalid={state.error ? true : undefined}
          className="admin-input"
        />
      </label>

      <button type="submit" disabled={pending} className="admin-btn-primary mt-2">
        {pending ? "მიმდინარეობს…" : "პაროლის შეცვლა"}
      </button>
    </form>
  );
}
