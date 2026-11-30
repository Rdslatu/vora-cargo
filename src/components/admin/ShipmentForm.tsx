"use client";

import { useActionState } from "react";
import { createShipmentAction, updateShipmentAction, type ActionState } from "@/app/admin/actions";
import { SERVICE_OPTIONS } from "@/lib/validation";

export type ShipmentFormValues = {
  service?: string;
  quoteId?: number | null;
  shipperName?: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  origin?: string;
  destination?: string;
  receiverName?: string | null;
  description?: string | null;
  pieces?: number | null;
  weightLbs?: number | null;
  reference?: string | null;
  shipDate?: string | null; // YYYY-MM-DD
  estimatedDelivery?: string | null;
  estimatedDeliveryEnd?: string | null;
};

function F({ id, label, children, wide = false }: { id: string; label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "wide" : ""}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

export function ShipmentForm({ id, values = {} }: { id?: number; values?: ShipmentFormValues }) {
  const action = id ? updateShipmentAction.bind(null, id) : createShipmentAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, undefined);
  const v = values;
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };

  return (
    <form className="a-form" action={formAction}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      {v.quoteId ? <input type="hidden" name="quoteId" value={v.quoteId} /> : null}

      <div className="a-kv" style={{ gap: 12 }}>
        <F id="service" label="Service">
          <select id="service" name="service" className="a-select" style={{ width: "100%" }} defaultValue={v.service ?? "FTL"}>
            {SERVICE_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </F>
        <F id="reference" label="Customer reference / PO">
          <input id="reference" name="reference" {...inp} maxLength={80} defaultValue={v.reference ?? ""} placeholder="PO-10422" />
        </F>

        <F id="shipperName" label="Shipper (company) *">
          <input id="shipperName" name="shipperName" {...inp} required maxLength={160} defaultValue={v.shipperName ?? ""} />
        </F>
        <F id="receiverName" label="Receiver / consignee">
          <input id="receiverName" name="receiverName" {...inp} maxLength={160} defaultValue={v.receiverName ?? ""} />
        </F>

        <F id="origin" label="Origin *">
          <input id="origin" name="origin" {...inp} required maxLength={180} defaultValue={v.origin ?? ""} placeholder="City, state, ZIP" />
        </F>
        <F id="destination" label="Destination *">
          <input id="destination" name="destination" {...inp} required maxLength={180} defaultValue={v.destination ?? ""} placeholder="City, state, ZIP" />
        </F>

        <F id="contactName" label="Contact name">
          <input id="contactName" name="contactName" {...inp} maxLength={120} defaultValue={v.contactName ?? ""} />
        </F>
        <F id="contactEmail" label="Contact email (gets the tracking link)">
          <input id="contactEmail" name="contactEmail" type="email" {...inp} defaultValue={v.contactEmail ?? ""} />
        </F>
        <F id="contactPhone" label="Contact phone">
          <input id="contactPhone" name="contactPhone" {...inp} maxLength={40} defaultValue={v.contactPhone ?? ""} />
        </F>
        <F id="description" label="Contents">
          <input id="description" name="description" {...inp} maxLength={180} defaultValue={v.description ?? ""} placeholder="e.g. 24 pallets packaged goods" />
        </F>

        <F id="pieces" label="Pieces / pallets">
          <input id="pieces" name="pieces" type="number" min={0} {...inp} defaultValue={v.pieces ?? ""} />
        </F>
        <F id="weightLbs" label="Weight (lb)">
          <input id="weightLbs" name="weightLbs" type="number" min={0} {...inp} defaultValue={v.weightLbs ?? ""} />
        </F>

        <F id="shipDate" label="Ship date">
          <input id="shipDate" name="shipDate" type="date" {...inp} defaultValue={v.shipDate ?? ""} />
        </F>
        <F id="estimatedDelivery" label="Estimated delivery (from)">
          <input id="estimatedDelivery" name="estimatedDelivery" type="date" {...inp} defaultValue={v.estimatedDelivery ?? ""} />
        </F>
        <F id="estimatedDeliveryEnd" label="Estimated delivery (to, optional)">
          <input id="estimatedDeliveryEnd" name="estimatedDeliveryEnd" type="date" {...inp} defaultValue={v.estimatedDeliveryEnd ?? ""} />
        </F>
      </div>

      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : id ? "Save details" : "Create shipment & generate tracking number"}
        </button>
      </div>
    </form>
  );
}
