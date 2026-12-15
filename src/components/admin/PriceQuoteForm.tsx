"use client";

import { useActionState } from "react";
import { priceQuoteAction, type ActionState } from "@/app/admin/actions";

export function PriceQuoteForm({
  quoteId,
  values,
}: {
  quoteId: number;
  values: { priceFreight?: string; priceCustoms?: string; priceDelivery?: string; currency: string; validUntil?: string; nextDeparture?: string | null; quoteNote?: string | null };
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(priceQuoteAction.bind(null, quoteId), undefined);
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };
  return (
    <form className="a-form" action={action}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      <div className="a-kv" style={{ gap: 10 }}>
        <div>
          <label htmlFor="pf">Freight ({values.currency})</label>
          <input id="pf" name="priceFreight" type="number" min={0} step="0.01" {...inp} defaultValue={values.priceFreight ?? ""} />
        </div>
        <div>
          <label htmlFor="pc">Customs clearance</label>
          <input id="pc" name="priceCustoms" type="number" min={0} step="0.01" {...inp} defaultValue={values.priceCustoms ?? ""} />
        </div>
        <div>
          <label htmlFor="pd">Pickup and delivery</label>
          <input id="pd" name="priceDelivery" type="number" min={0} step="0.01" {...inp} defaultValue={values.priceDelivery ?? ""} />
        </div>
        <div>
          <label htmlFor="cur">Currency</label>
          <input id="cur" name="currency" {...inp} maxLength={3} defaultValue={values.currency} />
        </div>
        <div>
          <label htmlFor="vu">Valid until</label>
          <input id="vu" name="validUntil" type="date" {...inp} defaultValue={values.validUntil ?? ""} />
        </div>
        <div>
          <label htmlFor="nd">Next departure</label>
          <input id="nd" name="nextDeparture" {...inp} maxLength={160} defaultValue={values.nextDeparture ?? ""} placeholder="MV Example, Tue 14 Jan" />
        </div>
        <div className="wide">
          <label htmlFor="qn">Message to the customer</label>
          <textarea id="qn" name="quoteNote" className="a-textarea" rows={3} maxLength={5000} defaultValue={values.quoteNote ?? ""} placeholder="What's included, what's excluded, transit time…" />
        </div>
      </div>
      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Send price (mark as Quoted)"}
        </button>
      </div>
    </form>
  );
}
