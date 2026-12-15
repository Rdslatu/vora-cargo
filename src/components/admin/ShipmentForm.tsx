"use client";

import { useActionState } from "react";
import { createShipmentAction, updateShipmentAction, type ActionState } from "@/app/admin/actions";
import { CONTAINER_SIZES, MODE_OPTIONS } from "@/lib/validation";

export type ShipmentFormValues = {
  mode?: string;
  quoteId?: number | null;
  customerId?: number | null;
  shipperName?: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  origin?: string;
  destination?: string;
  receiverName?: string | null;
  description?: string | null;
  pieces?: number | null;
  weightKg?: number | null;
  volumeCbm?: string | number | null;
  containerNumber?: string | null;
  containerSize?: string | null;
  billOfLading?: string | null;
  reference?: string | null;
  shipDate?: string | null;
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

export function ShipmentForm({ id, values = {}, customers = [] }: { id?: number; values?: ShipmentFormValues; customers?: { id: number; name: string; company: string | null; email: string }[] }) {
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
        <F id="mode" label="Mode">
          <select id="mode" name="mode" className="a-select" style={{ width: "100%" }} defaultValue={v.mode ?? "SEA_FCL"}>
            {MODE_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </F>
        <F id="customerId" label="Customer account">
          <select id="customerId" name="customerId" className="a-select" style={{ width: "100%" }} defaultValue={v.customerId ?? ""}>
            <option value="">— match by contact email —</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company ? `${c.company} · ` : ""}
                {c.name} ({c.email})
              </option>
            ))}
          </select>
        </F>

        <F id="shipperName" label="Shipper (company) *">
          <input id="shipperName" name="shipperName" {...inp} required maxLength={160} defaultValue={v.shipperName ?? ""} />
        </F>
        <F id="receiverName" label="Receiver / consignee">
          <input id="receiverName" name="receiverName" {...inp} maxLength={160} defaultValue={v.receiverName ?? ""} />
        </F>

        <F id="origin" label="Origin *">
          <input id="origin" name="origin" {...inp} required maxLength={180} defaultValue={v.origin ?? ""} placeholder="City, port or address" />
        </F>
        <F id="destination" label="Destination *">
          <input id="destination" name="destination" {...inp} required maxLength={180} defaultValue={v.destination ?? "Dili, Timor-Leste"} />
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
          <input id="description" name="description" {...inp} maxLength={180} defaultValue={v.description ?? ""} placeholder="e.g. 24 pallets of tiles" />
        </F>

        <F id="pieces" label="Pieces / pallets">
          <input id="pieces" name="pieces" type="number" min={0} {...inp} defaultValue={v.pieces ?? ""} />
        </F>
        <F id="weightKg" label="Weight (kg)">
          <input id="weightKg" name="weightKg" type="number" min={0} {...inp} defaultValue={v.weightKg ?? ""} />
        </F>
        <F id="volumeCbm" label="Volume (m³)">
          <input id="volumeCbm" name="volumeCbm" type="number" min={0} step="0.01" {...inp} defaultValue={v.volumeCbm ?? ""} />
        </F>
        <F id="containerSize" label="Container size">
          <select id="containerSize" name="containerSize" className="a-select" style={{ width: "100%" }} defaultValue={v.containerSize ?? ""}>
            <option value="">—</option>
            {CONTAINER_SIZES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </F>
        <F id="containerNumber" label="Container number">
          <input id="containerNumber" name="containerNumber" {...inp} maxLength={20} defaultValue={v.containerNumber ?? ""} placeholder="ABCD1234567" />
        </F>
        <F id="billOfLading" label="Bill of lading / air waybill no.">
          <input id="billOfLading" name="billOfLading" {...inp} maxLength={60} defaultValue={v.billOfLading ?? ""} />
        </F>
        <F id="reference" label="Customer reference / PO">
          <input id="reference" name="reference" {...inp} maxLength={80} defaultValue={v.reference ?? ""} />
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
