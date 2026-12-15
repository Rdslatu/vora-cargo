import Link from "next/link";
import { Anchor, ArrowRightLeft, Check, CircleAlert, FileText, Lock, MapPin, Package, Plane, Truck } from "lucide-react";
import type { Shipment, ShipmentLeg, TrackingEvent } from "@prisma/client";
import { formatCbm, formatDate, formatDateRange, formatKg, formatNumber, formatTrackingDateTime, formatTrackingDay, formatTrackingTime } from "@/lib/format";
import { modeLabel, modeGroup } from "@/lib/validation";
import { PROGRESS_STEPS, customerStatus, formatTrackingNumber, shipmentStatus } from "@/lib/tracking";

export type TrackedShipment = Shipment & { events: TrackingEvent[]; legs: ShipmentLeg[] };

function ModeGlyph({ mode, size = 22 }: { mode: string; size?: number }) {
  const g = modeGroup(mode);
  return g === "Air" ? <Plane size={size} /> : g === "Road" ? <Truck size={size} /> : <Anchor size={size} />;
}

export function TrackingResult({ shipment, customerView = false, signedIn = false }: { shipment: TrackedShipment; customerView?: boolean; signedIn?: boolean }) {
  const status = shipmentStatus(shipment.status);
  const exception = status.step < 0;
  const delivered = shipment.status === "DELIVERED";
  const events = [...shipment.events].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  const latest = events[0];
  const legs = [...shipment.legs].sort((a, b) => a.sequence - b.sequence);

  // Furthest milestone reached (exceptions don't move it back).
  const reached = Math.max(0, ...shipment.events.map((e) => shipmentStatus(e.status).step));
  const current = PROGRESS_STEPS.find((s) => s.step === reached) ?? PROGRESS_STEPS[0];
  const nextStep = PROGRESS_STEPS.find((s) => s.step === reached + 1);
  const eventFor = (value: string) => shipment.events.filter((e) => e.status === value).sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())[0];

  // Rough position along the route for the illustration: 0 at origin, 1 at destination.
  const pos = Math.min(1, Math.max(0, (reached - 1.5) / 2.5));

  return (
    <>
      <div className="track-head">
        <div>
          {/* The portal page already shows the shipment number in its header. */}
          {!customerView && <h2>Shipment {formatTrackingNumber(shipment.trackingNumber)}</h2>}
          <p>{latest ? `Last updated ${formatTrackingDateTime(latest.occurredAt)}.` : "No scans yet."}</p>
        </div>
        {!customerView && (
          <Link className="btn white" href={signedIn ? `/account/shipments/${shipment.id}` : `/login?next=/account/shipments/${shipment.id}`} style={{ border: "1px solid #c7d3e6" }}>
            Open in My Vora Cargo
          </Link>
        )}
      </div>

      <div className="facts">
        <div>
          <small>Reference</small>
          <strong>{shipment.trackingNumber}</strong>
        </div>
        <div>
          <small>Status</small>
          <strong>
            <span className={`dot ${delivered ? "green" : exception ? "amber" : ""}`} /> {exception ? status.label : customerStatus(shipment.status)}
          </strong>
        </div>
        <div>
          <small>Route</small>
          <strong style={{ fontSize: 19 }}>
            {shipment.origin.split(",")[0]} <ArrowRightLeft size={16} /> {shipment.destination.split(",")[0]}
          </strong>
        </div>
        <div>
          <small>{delivered ? "Delivered" : "Estimated arrival"}</small>
          <strong style={{ fontSize: 19 }}>{delivered && shipment.deliveredAt ? formatDate(shipment.deliveredAt) : formatDateRange(shipment.estimatedDelivery, shipment.estimatedDeliveryEnd)}</strong>
        </div>
      </div>

      <div className="progress-panel">
        <h3>Shipment progress</h3>
        {exception && (
          <p style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 24, background: "rgba(224,161,0,0.18)", padding: "14px 18px" }}>
            <CircleAlert size={20} /> <strong>{status.label}:</strong> {latest?.description ?? status.description}
          </p>
        )}
        <ol className="milestones">
          {PROGRESS_STEPS.map((s) => {
            const ev = eventFor(s.value);
            const state = s.step < reached || (s.step === reached && ev) ? "done" : s.step === reached + 1 && !exception ? "current" : "";
            const cls = exception && s.step === reached + 1 ? "hold" : state;
            return (
              <li key={s.value} className={cls}>
                <span className="ring">{state === "done" ? <Check size={22} /> : <StepIcon value={s.value} />}</span>
                <strong>{s.label}</strong>
                <small>{ev ? `${formatTrackingDay(ev.occurredAt).replace(/, \d{4}$/, "")}, ${formatTrackingTime(ev.occurredAt).split(" (")[0]}` : s.step > reached ? "Estimated" : "—"}</small>
              </li>
            );
          })}
        </ol>
        {nextStep && !delivered && !exception ? (
          <div className="next-step">
            <div className="hl">
              <small>Next step{shipment.estimatedDelivery && nextStep.value === "DELIVERED" ? `, estimated ${formatDate(shipment.estimatedDelivery, { timeZone: "UTC" })}` : ""}</small>
              <strong>{nextStep.label}</strong>
            </div>
            <div>
              <small>Where</small>
              <strong>{nextStep.value === "DELIVERED" ? shipment.destination : nextStep.value === "ARRIVED" ? shipment.destination.split(",")[0] : nextStep.where}</strong>
            </div>
            <div>
              <small>What happens</small>
              <span>{nextStep.description}</span>
            </div>
          </div>
        ) : (
          <div className="next-step">
            <div className="hl">
              <small>Status</small>
              <strong>{delivered ? "Delivered" : current.label}</strong>
            </div>
            <div>
              <small>{delivered ? "Signed by" : "Where"}</small>
              <strong>{delivered ? (shipment.signedBy ?? "—") : (latest?.location ?? "—")}</strong>
            </div>
            <div>
              <small>What happens</small>
              <span>{delivered ? "Your cargo has been delivered. Documents and the final invoice are in My Vora Cargo." : status.description}</span>
            </div>
          </div>
        )}
      </div>

      <div className="track-grid">
        <div className="route-map">
          <div className="endpoints">
            <div>
              <small>Origin</small>
              <strong>{shipment.origin}</strong>
            </div>
            <ModeGlyph mode={shipment.mode} size={28} />
            <div style={{ textAlign: "right" }}>
              <small>Destination</small>
              <strong>{shipment.destination}</strong>
            </div>
          </div>
          <div className="line">
            <span style={{ left: `${delivered ? 100 : Math.round(pos * 100)}%` }}>
              <ModeGlyph mode={shipment.mode} size={14} />
            </span>
          </div>
          <div className="legs">
            {legs.length === 0 ? (
              <div>
                <span>{modeLabel(shipment.mode)}</span>
                <span>{shipment.shipDate ? `Ship date ${formatDate(shipment.shipDate, { timeZone: "UTC" })}` : ""}</span>
              </div>
            ) : (
              legs.map((l) => (
                <div key={l.id}>
                  <span>
                    {l.carrierRef ? `${l.carrierRef} · ` : ""}
                    {l.departurePoint} → {l.arrivalPoint}
                  </span>
                  <span>{l.actualArrival ? `Arrived ${formatDate(l.actualArrival)}` : l.estimatedArrival ? `ETA ${formatDate(l.estimatedArrival)}` : ""}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="detail-table">
          <h3>
            <Package size={22} /> Shipment details
          </h3>
          <dl>
            <div>
              <dt>Mode</dt>
              <dd>{modeLabel(shipment.mode)}</dd>
            </div>
            {shipment.containerNumber && (
              <div>
                <dt>Container</dt>
                <dd>{shipment.containerNumber}</dd>
              </div>
            )}
            {shipment.containerSize && (
              <div>
                <dt>Size</dt>
                <dd>{shipment.containerSize}</dd>
              </div>
            )}
            {shipment.billOfLading && (
              <div>
                <dt>{modeGroup(shipment.mode) === "Air" ? "Air waybill" : "Bill of lading"}</dt>
                <dd>{shipment.billOfLading}</dd>
              </div>
            )}
            <div>
              <dt>Packages</dt>
              <dd>{shipment.pieces ? `${formatNumber(shipment.pieces)} pcs` : "—"}</dd>
            </div>
            <div>
              <dt>Weight</dt>
              <dd>{formatKg(shipment.weightKg)}</dd>
            </div>
            {shipment.volumeCbm && (
              <div>
                <dt>Volume</dt>
                <dd>{formatCbm(shipment.volumeCbm)}</dd>
              </div>
            )}
            {shipment.description && (
              <div>
                <dt>Contents</dt>
                <dd>{shipment.description}</dd>
              </div>
            )}
            {shipment.reference && (
              <div>
                <dt>Your reference</dt>
                <dd>{shipment.reference}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {!customerView && (
        <div className="track-grid" style={{ marginTop: 12 }}>
          <div className="card">
            <FileText size={28} className="icon" />
            <h3>Documents</h3>
            <p>Log in to download the bill of lading, customs documents and invoices for this shipment.</p>
            <div>
              <Link className="btn primary" href={signedIn ? `/account/shipments/${shipment.id}` : `/login?next=/account/shipments/${shipment.id}`}>
                {signedIn ? "Open documents" : "Log in"}
              </Link>
            </div>
          </div>
          <div className="card">
            <Lock size={28} className="icon" />
            <h3>Get updates</h3>
            <p>Account holders get an email at each milestone, with documents and invoices in one place.</p>
            <div>
              <Link className="btn white" href={signedIn ? "/account" : "/register"} style={{ border: "1px solid #c7d3e6" }}>
                {signedIn ? "My Vora Cargo" : "Create an account"}
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="history">
        <h3>Event log</h3>
        {events.length === 0 ? (
          <p className="muted">No events yet.</p>
        ) : (
          <ul>
            {events.map((e) => (
              <li key={e.id}>
                <small>
                  {formatTrackingDay(e.occurredAt)}
                  <br />
                  {formatTrackingTime(e.occurredAt)}
                </small>
                <div>
                  <strong>{e.description}</strong>
                  {e.location && (
                    <span>
                      <MapPin size={12} style={{ display: "inline", verticalAlign: -1 }} /> {e.location}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function StepIcon({ value }: { value: string }) {
  switch (value) {
    case "BOOKED":
      return <Check size={22} />;
    case "CARGO_RECEIVED":
      return <Package size={22} />;
    case "DEPARTED":
      return <Anchor size={22} />;
    case "ARRIVED":
      return <MapPin size={22} />;
    case "CUSTOMS_CLEARED":
      return <FileText size={22} />;
    case "OUT_FOR_DELIVERY":
      return <Truck size={22} />;
    default:
      return <Check size={22} />;
  }
}
