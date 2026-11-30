"use client";

import { useActionState, useState } from "react";
import { addTrackingEventAction, type ActionState } from "@/app/admin/actions";
import { SHIPMENT_STATUSES, shipmentStatus, type ShipmentStatusValue } from "@/lib/tracking";

function nowLocal() {
  const d = new Date();
  d.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TrackingEventForm({ shipmentId, currentStatus, lastLocation }: { shipmentId: number; currentStatus: string; lastLocation?: string | null }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addTrackingEventAction.bind(null, shipmentId), undefined);

  // Suggest the next logical step.
  const cur = shipmentStatus(currentStatus);
  const next = SHIPMENT_STATUSES.find((s) => s.step === cur.step + 1) ?? cur;
  const [status, setStatus] = useState<ShipmentStatusValue>(next.value);
  const [description, setDescription] = useState<string>(next.defaultEvent);

  return (
    <form className="a-form" action={formAction}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}

      <label htmlFor="ev-status">New status</label>
      <select
        id="ev-status"
        name="status"
        className="a-select"
        value={status}
        onChange={(e) => {
          const v = e.target.value as ShipmentStatusValue;
          setStatus(v);
          setDescription(shipmentStatus(v).defaultEvent);
        }}
      >
        {SHIPMENT_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <label htmlFor="ev-description">Status update (shown to the customer)</label>
      <input id="ev-description" name="description" className="a-input" style={{ width: "100%" }} required maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} />

      <label htmlFor="ev-location">Location</label>
      <input id="ev-location" name="location" className="a-input" style={{ width: "100%" }} maxLength={160} defaultValue={lastLocation ?? ""} placeholder="e.g. Dallas, TX – Vora hub" />

      <label htmlFor="ev-time">Time</label>
      <input id="ev-time" name="occurredAt" type="datetime-local" className="a-input" style={{ width: "100%" }} defaultValue={nowLocal()} />

      {status === "DELIVERED" && (
        <>
          <label htmlFor="ev-signed">Signed by</label>
          <input id="ev-signed" name="signedBy" className="a-input" style={{ width: "100%" }} maxLength={120} placeholder="Receiver's name" />
        </>
      )}

      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add tracking event"}
        </button>
      </div>
    </form>
  );
}
