"use client";

import { useActionState } from "react";
import { createInvoiceAction, type ActionState } from "@/app/admin/actions";

export function InvoiceForm({ shipmentId, defaults }: { shipmentId: number; defaults?: { freight?: string; customs?: string; delivery?: string } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createInvoiceAction.bind(null, shipmentId), undefined);
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };
  const rows = [
    ["Freight", defaults?.freight],
    ["Customs clearance", defaults?.customs],
    ["Pickup and delivery", defaults?.delivery],
    ["", ""],
  ];
  return (
    <form className="a-form" action={action}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      {rows.map(([label, amount], i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8 }}>
          <input name={`label${i + 1}`} {...inp} maxLength={120} defaultValue={label ?? ""} placeholder={`Line ${i + 1}`} aria-label={`Line ${i + 1} label`} />
          <input name={`amount${i + 1}`} type="number" min={0} step="0.01" {...inp} defaultValue={amount ?? ""} placeholder="0.00" aria-label={`Line ${i + 1} amount`} />
        </div>
      ))}
      <div className="a-kv" style={{ gap: 10 }}>
        <div>
          <label htmlFor="inv-cur">Currency</label>
          <input id="inv-cur" name="currency" {...inp} maxLength={3} defaultValue="USD" />
        </div>
        <div>
          <label htmlFor="inv-due">Due date</label>
          <input id="inv-due" name="dueDate" type="date" {...inp} />
        </div>
        <div className="wide">
          <label htmlFor="inv-note">Note on the invoice</label>
          <input id="inv-note" name="note" {...inp} maxLength={255} placeholder="e.g. Duties and taxes invoiced separately" />
        </div>
      </div>
      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Issuing…" : "Issue invoice"}
        </button>
      </div>
    </form>
  );
}
