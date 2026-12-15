"use client";

import { useActionState } from "react";
import { resetCustomerPasswordAction, type ActionState } from "@/app/admin/actions";

export function CustomerPasswordForm({ customerId }: { customerId: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(resetCustomerPasswordAction.bind(null, customerId), undefined);
  return (
    <form className="a-form" action={action}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      <label htmlFor="cpw">New password</label>
      <input id="cpw" name="password" type="password" className="a-input" style={{ width: "100%" }} minLength={8} required autoComplete="new-password" />
      <div className="row">
        <button className="a-btn" type="submit" disabled={pending}>
          {pending ? "Resetting…" : "Reset password"}
        </button>
      </div>
    </form>
  );
}
