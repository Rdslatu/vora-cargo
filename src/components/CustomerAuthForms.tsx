"use client";

import { useActionState } from "react";
import Link from "next/link";
import { customerLoginAction, registerAction, type ActionState } from "@/app/public-actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(customerLoginAction, undefined);
  return (
    <form className="form" action={action}>
      {state?.error && (
        <div className="form-banner" role="alert">
          {state.error}
        </div>
      )}
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="l-email">Email address</label>
        <input id="l-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="l-password">Password</label>
        <input id="l-password" name="password" type="password" required autoComplete="current-password" />
        <span className="field-hint">
          <Link href="/contact?topic=other&subject=Password%20reset" className="link-ul">
            Forgot password?
          </Link>
        </span>
      </div>
      <label className="check">
        <input type="checkbox" name="remember" defaultChecked />
        <span>Keep me logged in on this device</span>
      </label>
      <div>
        <button className="btn primary lg" type="submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </div>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(registerAction, undefined);
  return (
    <form className="form" action={action}>
      {state?.error && (
        <div className="form-banner" role="alert">
          {state.error}
        </div>
      )}
      <input type="hidden" name="next" value={next} />
      <div className="form-grid">
        <div className="field">
          <label htmlFor="r-name">Full name *</label>
          <input id="r-name" name="name" required maxLength={120} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="r-company">Company or organisation</label>
          <input id="r-company" name="company" maxLength={160} autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="r-email">Email address *</label>
          <input id="r-email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="r-phone">Phone or WhatsApp</label>
          <input id="r-phone" name="phone" maxLength={40} autoComplete="tel" />
        </div>
        <div className="field full">
          <label htmlFor="r-password">Password *</label>
          <input id="r-password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <span className="field-hint">At least 8 characters.</span>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="consent" required />
        <span>
          I accept the <Link href="/legal/terms">terms of service</Link> and <Link href="/legal/privacy">privacy policy</Link>. *
        </span>
      </label>
      <div>
        <button className="btn primary lg" type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </button>
      </div>
    </form>
  );
}
