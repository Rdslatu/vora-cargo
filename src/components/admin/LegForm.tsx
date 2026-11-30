"use client";

import { useActionState } from "react";
import { addLegAction, type ActionState } from "@/app/admin/actions";

export function LegForm({ shipmentId, defaultFrom, defaultTo }: { shipmentId: number; defaultFrom?: string; defaultTo?: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addLegAction.bind(null, shipmentId), undefined);
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };

  return (
    <form className="a-form" action={formAction}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}

      <div className="a-kv" style={{ gap: 10 }}>
        <div className="wide">
          <label htmlFor="leg-ref">Vehicle / unit number</label>
          <input id="leg-ref" name="carrierRef" {...inp} maxLength={80} placeholder="Unit 118 · Trailer 4421" />
        </div>
        <div>
          <label htmlFor="leg-from">Point of departure *</label>
          <input id="leg-from" name="departurePoint" {...inp} required maxLength={160} defaultValue={defaultFrom ?? ""} />
        </div>
        <div>
          <label htmlFor="leg-to">Point of arrival *</label>
          <input id="leg-to" name="arrivalPoint" {...inp} required maxLength={160} defaultValue={defaultTo ?? ""} />
        </div>
        <div>
          <label htmlFor="leg-ed">Estimated departure</label>
          <input id="leg-ed" name="estimatedDeparture" type="datetime-local" {...inp} />
        </div>
        <div>
          <label htmlFor="leg-ea">Estimated arrival</label>
          <input id="leg-ea" name="estimatedArrival" type="datetime-local" {...inp} />
        </div>
        <div>
          <label htmlFor="leg-ad">Actual departure</label>
          <input id="leg-ad" name="actualDeparture" type="datetime-local" {...inp} />
        </div>
        <div>
          <label htmlFor="leg-aa">Actual arrival</label>
          <input id="leg-aa" name="actualArrival" type="datetime-local" {...inp} />
        </div>
      </div>
      <div className="row">
        <button className="a-btn" type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add route leg"}
        </button>
      </div>
    </form>
  );
}
