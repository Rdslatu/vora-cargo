"use client";

import { useActionState } from "react";
import { contactAction, type ActionState } from "@/app/public-actions";

const TOPICS = [
  ["shipment", "Shipment"],
  ["quote", "Quote"],
  ["customs", "Customs"],
  ["billing", "Billing"],
  ["other", "Other"],
] as const;

export function ContactForm({
  initialTopic = "shipment",
  initialMessage = "",
  customer,
}: {
  initialTopic?: string;
  initialMessage?: string;
  customer?: { name: string; email: string; company: string | null; phone: string | null } | null;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(contactAction, undefined);

  if (state?.ok) {
    return (
      <div className="form-banner ok" role="status">
        {state.ok}
      </div>
    );
  }

  return (
    <form className="form" action={action} noValidate>
      {state?.error && (
        <div className="form-banner" role="alert">
          {state.error}
        </div>
      )}
      <div className="field">
        <label>What is it about?</label>
        <div className="chips" role="radiogroup">
          {TOPICS.map(([v, l]) => (
            <label key={v} className="chip" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <input type="radio" name="topic" value={v} defaultChecked={initialTopic === v} style={{ accentColor: "#3a84ef" }} /> {l}
            </label>
          ))}
        </div>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="c-name">Full name *</label>
          <input id="c-name" name="name" required maxLength={120} defaultValue={customer?.name ?? ""} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="c-company">Company (optional)</label>
          <input id="c-company" name="company" maxLength={160} defaultValue={customer?.company ?? ""} autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="c-email">Email *</label>
          <input id="c-email" name="email" type="email" required defaultValue={customer?.email ?? ""} autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="c-phone">Phone or WhatsApp</label>
          <input id="c-phone" name="phone" maxLength={40} defaultValue={customer?.phone ?? ""} autoComplete="tel" />
        </div>
        <div className="field full">
          <label htmlFor="c-ref">Shipment or quote reference</label>
          <input id="c-ref" name="reference" maxLength={40} placeholder="VC 4821 0937 56 or QT-8F3K2Q" />
        </div>
        <div className="field full">
          <label htmlFor="c-msg">Message *</label>
          <textarea id="c-msg" name="message" required maxLength={5000} defaultValue={initialMessage} />
        </div>
      </div>
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="c-web">Website</label>
        <input id="c-web" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
