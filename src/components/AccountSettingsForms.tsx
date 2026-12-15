"use client";

import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/account/actions";
import type { ActionState } from "@/app/public-actions";

export function ProfileForm({ customer }: { customer: { name: string; email: string; company: string | null; phone: string | null } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfileAction, undefined);
  return (
    <form className="form" action={action}>
      {state?.error && <div className="form-banner">{state.error}</div>}
      {state?.ok && <div className="form-banner ok">{state.ok}</div>}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="p-name">Full name</label>
          <input id="p-name" name="name" required defaultValue={customer.name} />
        </div>
        <div className="field">
          <label htmlFor="p-company">Company or organisation</label>
          <input id="p-company" name="company" defaultValue={customer.company ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="p-email">Email</label>
          <input id="p-email" value={customer.email} disabled />
          <span className="field-hint">To change your email, contact support.</span>
        </div>
        <div className="field">
          <label htmlFor="p-phone">Phone or WhatsApp</label>
          <input id="p-phone" name="phone" defaultValue={customer.phone ?? ""} />
        </div>
      </div>
      <div>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePasswordAction, undefined);
  return (
    <form className="form" action={action}>
      {state?.error && <div className="form-banner">{state.error}</div>}
      {state?.ok && <div className="form-banner ok">{state.ok}</div>}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pw-current">Current password</label>
          <input id="pw-current" name="current" type="password" required autoComplete="current-password" />
        </div>
        <div className="field">
          <label htmlFor="pw-next">New password</label>
          <input id="pw-next" name="next" type="password" required minLength={8} autoComplete="new-password" />
        </div>
      </div>
      <div>
        <button className="btn outline" type="submit" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
