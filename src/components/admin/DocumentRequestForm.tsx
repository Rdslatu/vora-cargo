"use client";

import { useActionState } from "react";
import { requestDocumentAction, type ActionState } from "@/app/admin/actions";
import { DOCUMENT_TYPES } from "@/lib/document-types";

export function DocumentRequestForm({ shipmentId }: { shipmentId: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestDocumentAction.bind(null, shipmentId), undefined);
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };
  return (
    <form className="a-form" action={action}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      <div className="a-kv" style={{ gap: 10 }}>
        <div>
          <label htmlFor="dr-type">Document</label>
          <select id="dr-type" name="type" className="a-select" style={{ width: "100%" }} defaultValue="PERMIT">
            {DOCUMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="dr-title">Title shown to the customer</label>
          <input id="dr-title" name="title" {...inp} required maxLength={160} placeholder="e.g. Import permit for medicines" />
        </div>
        <div>
          <label htmlFor="dr-by">Needed by</label>
          <input id="dr-by" name="neededBy" type="date" {...inp} />
        </div>
        <div>
          <label htmlFor="dr-note">Note</label>
          <input id="dr-note" name="note" {...inp} maxLength={255} placeholder="Why it's needed" />
        </div>
      </div>
      <div className="row">
        <button className="a-btn" type="submit" disabled={pending}>
          {pending ? "Requesting…" : "Request from customer"}
        </button>
      </div>
    </form>
  );
}
