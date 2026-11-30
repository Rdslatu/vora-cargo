"use client";

import { useActionState } from "react";
import { loginAction, type ActionState } from "@/app/admin/actions";


export function LoginForm({ next, signedOut = false }: { next: string; signedOut?: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(loginAction, undefined);

  return (
    <div className="a-login">
      <form className="a-login-card" action={action}>
        <div className="brand-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Vora Cargo" />
          <small style={{ fontWeight: 500, color: "#8a8a8a" }}>Admin</small>
        </div>
        <div>
          <h1>Sign in</h1>
          <p>Sign in with your admin email and password.</p>
        </div>
        {signedOut && !state?.error && (
          <div className="a-flash" style={{ margin: 0 }}>
            Your account is no longer active. Sign in with another account.
          </div>
        )}
        {state?.error && (
          <div className="a-flash error" style={{ margin: 0 }}>
            {state.error}
          </div>
        )}
        <input type="hidden" name="next" value={next} />
        <div className="a-form">
          <label htmlFor="username">Email</label>
          <input id="username" name="username" className="a-input" autoComplete="username" required placeholder="you@company.com" />
        </div>
        <div className="a-form">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            className="a-input"
            autoComplete="current-password"
            required
          />
        </div>
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
