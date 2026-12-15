"use client";

import { useActionState } from "react";
import { saveRouteAction, type ActionState } from "@/app/admin/actions";
import { MODE_OPTIONS } from "@/lib/validation";

export type RouteValues = { id?: number; mode?: string; from?: string; to?: string; service?: string; departs?: string; cutoff?: string | null; transit?: string; sortOrder?: number; active?: boolean };

export function RouteForm({ values = {}, onDone }: { values?: RouteValues; onDone?: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveRouteAction.bind(null, values.id ?? null), undefined);
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };
  return (
    <form
      className="a-form"
      action={async (fd) => {
        await action(fd);
        onDone?.();
      }}
    >
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      <div className="a-kv" style={{ gap: 10 }}>
        <div>
          <label htmlFor="r-mode">Mode</label>
          <select id="r-mode" name="mode" className="a-select" style={{ width: "100%" }} defaultValue={values.mode ?? "SEA_FCL"}>
            {MODE_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="r-service">Service</label>
          <input id="r-service" name="service" {...inp} required defaultValue={values.service ?? ""} placeholder="FCL and LCL" />
        </div>
        <div>
          <label htmlFor="r-from">From</label>
          <input id="r-from" name="from" {...inp} required defaultValue={values.from ?? "Dili"} />
        </div>
        <div>
          <label htmlFor="r-to">To</label>
          <input id="r-to" name="to" {...inp} required defaultValue={values.to ?? ""} placeholder="Darwin" />
        </div>
        <div>
          <label htmlFor="r-departs">Departs</label>
          <input id="r-departs" name="departs" {...inp} required defaultValue={values.departs ?? ""} placeholder="Every Tuesday" />
        </div>
        <div>
          <label htmlFor="r-cutoff">Cut-off</label>
          <input id="r-cutoff" name="cutoff" {...inp} defaultValue={values.cutoff ?? ""} placeholder="Friday before" />
        </div>
        <div>
          <label htmlFor="r-transit">Transit time</label>
          <input id="r-transit" name="transit" {...inp} required defaultValue={values.transit ?? ""} placeholder="5 days" />
        </div>
        <div>
          <label htmlFor="r-sort">Sort order</label>
          <input id="r-sort" name="sortOrder" type="number" min={0} {...inp} defaultValue={values.sortOrder ?? 0} />
        </div>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", color: "#303030", fontWeight: 500 }}>
        <input type="checkbox" name="active" defaultChecked={values.active ?? true} /> Shown on the public schedule
      </label>
      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : values.id ? "Save route" : "Add route"}
        </button>
      </div>
    </form>
  );
}
