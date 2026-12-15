"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRightLeft } from "lucide-react";
import { ModeIcon } from "@/components/ServiceIcon";
import { modeGroup } from "@/lib/validation";

export type RouteRow = {
  id: number;
  mode: string;
  from: string;
  to: string;
  service: string;
  departs: string;
  cutoff: string | null;
  transit: string;
};

export function RoutesTable({
  routes,
  compact = false,
  initialGroup = "All",
  initialFrom = "",
  initialTo = "",
  showSearch = false,
}: {
  routes: RouteRow[];
  compact?: boolean;
  initialGroup?: string;
  initialFrom?: string;
  initialTo?: string;
  showSearch?: boolean;
}) {
  const [group, setGroup] = useState(initialGroup);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const rows = useMemo(
    () =>
      routes.filter((r) => {
        if (group !== "All" && modeGroup(r.mode) !== group) return false;
        const hay = `${r.from} ${r.to}`.toLowerCase();
        if (from && !hay.includes(from.toLowerCase())) return false;
        if (to && !hay.includes(to.toLowerCase())) return false;
        return true;
      }),
    [routes, group, from, to],
  );

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        {showSearch ? (
          <form
            className="form-grid three"
            style={{ flex: 1, maxWidth: 720 }}
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <div className="field">
              <label htmlFor="rt-from">From</label>
              <input id="rt-from" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Dili" />
            </div>
            <div className="field">
              <label htmlFor="rt-to">To</label>
              <input id="rt-to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Darwin" />
            </div>
            <div className="field" style={{ alignSelf: "end" }}>
              <button className="btn primary" type="submit">
                Search
              </button>
            </div>
          </form>
        ) : (
          <span />
        )}
        <div className="chips" role="group" aria-label="Filter by mode">
          {["All", "Sea", "Air", "Road"].map((g) => (
            <button key={g} className="chip" type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
        </div>
      </div>

      {!compact && (
        <p className="muted" style={{ marginBottom: 12 }}>
          {rows.length} route{rows.length === 1 ? "" : "s"}
        </p>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Route</th>
              <th>Mode</th>
              <th>Service</th>
              <th>Departs</th>
              {!compact && <th>Cut-off</th>}
              <th>Transit time</th>
              {!compact && <th aria-label="Book" />}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: "#5c5c5c" }}>
                  No routes match. Try another place or mode, or ask us for a custom routing.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const g = modeGroup(r.mode);
                return (
                  <tr key={r.id}>
                    <td>
                      <strong style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        {r.from} <ArrowRightLeft size={14} /> {r.to}
                      </strong>
                    </td>
                    <td>
                      <span className="mode">
                        <ModeIcon mode={r.mode} size={18} /> {g}
                      </span>
                    </td>
                    <td>{r.service}</td>
                    <td>{r.departs}</td>
                    {!compact && <td>{r.cutoff ?? "—"}</td>}
                    <td>{r.transit}</td>
                    {!compact && (
                      <td style={{ textAlign: "right" }}>
                        <Link className="btn primary" href={`/quote?mode=${r.mode}&origin=${encodeURIComponent(r.from)}&destination=${encodeURIComponent(r.to)}`}>
                          Book
                        </Link>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
