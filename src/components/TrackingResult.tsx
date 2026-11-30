import { Check, CircleAlert, Clock, FileText, List, Printer, Route, Truck } from "lucide-react";
import type { Shipment, ShipmentLeg, TrackingEvent } from "@prisma/client";
import {
  formatDate,
  formatDateRange,
  formatNumber,
  formatTrackingDateTime,
  formatTrackingDay,
  formatTrackingTime,
  formatWeekday,
} from "@/lib/format";
import { serviceLabel } from "@/lib/validation";
import { PROGRESS_STEPS, shipmentStatus } from "@/lib/tracking";
import { TrackingTabs } from "./TrackingTabs";
import { PrintButton } from "./PrintButton";

export type TrackedShipment = Shipment & { events: TrackingEvent[]; legs: ShipmentLeg[] };

const fmtOpt = (d?: Date | null) => (d ? formatTrackingDateTime(d) : "—");

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="track-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function TrackingResult({ shipment }: { shipment: TrackedShipment }) {
  const status = shipmentStatus(shipment.status);
  const exception = status.step < 0;
  const delivered = shipment.status === "DELIVERED";

  const events = [...shipment.events].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  const latest = events[0];
  const legs = [...shipment.legs].sort((a, b) => a.sequence - b.sequence);

  // Progress: the furthest step reached across all events (an exception doesn't move it back).
  const reached = Math.max(0, ...shipment.events.map((e) => shipmentStatus(e.status).step));
  const total = PROGRESS_STEPS.length - 1;
  const pct = Math.round((reached / total) * 100);

  // Timeline grouped by day (display time zone).
  const days: { key: string; weekday: string; day: string; items: TrackingEvent[] }[] = [];
  for (const e of events) {
    const key = formatTrackingDay(e.occurredAt);
    const g = days[days.length - 1];
    if (g && g.key === key) g.items.push(e);
    else days.push({ key, weekday: formatWeekday(e.occurredAt), day: key, items: [e] });
  }

  const details = (
    <div className="track-table">
      <Row label="Service" value={serviceLabel(shipment.service)} />
      <Row label="Total pieces" value={shipment.pieces ? formatNumber(shipment.pieces) : "—"} />
      <Row label="Weight" value={shipment.weightLbs ? `${formatNumber(shipment.weightLbs)} LB` : "—"} />
      {shipment.description && <Row label="Contents" value={shipment.description} />}
      <Row label="Shipper" value={shipment.shipperName} />
      <Row label="Origin" value={shipment.origin} />
      <Row label="Destination" value={shipment.destination} />
      {shipment.receiverName && <Row label="Receiver" value={shipment.receiverName} />}
      <Row label="Ship date" value={formatDate(shipment.shipDate, { timeZone: "UTC" })} />
      <Row label="Estimated delivery" value={formatDateRange(shipment.estimatedDelivery, shipment.estimatedDeliveryEnd)} />
      {delivered && shipment.deliveredAt && <Row label="Delivered" value={formatTrackingDateTime(shipment.deliveredAt)} />}
      {delivered && shipment.signedBy && <Row label="Signed by" value={shipment.signedBy} />}
      <Row label="Tracking number" value={shipment.trackingNumber} />
      {shipment.reference && <Row label="Reference" value={shipment.reference} />}
    </div>
  );

  const routeDetails =
    legs.length === 0 ? (
      <p className="track-empty">Route details will appear once the shipment is assigned to a vehicle.</p>
    ) : (
      <div className="track-legs">
        {legs.map((leg, i) => (
          <div className="track-table" key={leg.id}>
            <h4>
              Leg {i + 1} of {legs.length}
            </h4>
            <Row label="Vehicle / unit number" value={leg.carrierRef ?? "—"} />
            <Row label="Point of departure" value={leg.departurePoint} />
            <Row label="Point of arrival" value={leg.arrivalPoint} />
            <Row label={leg.actualDeparture ? "Departed" : "Estimated departure"} value={fmtOpt(leg.actualDeparture ?? leg.estimatedDeparture)} />
            <Row label={leg.actualArrival ? "Arrived" : "Estimated arrival"} value={fmtOpt(leg.actualArrival ?? leg.estimatedArrival)} />
          </div>
        ))}
      </div>
    );

  const timeline =
    days.length === 0 ? (
      <p className="track-empty">No scans yet. Tracking events appear here as the shipment moves.</p>
    ) : (
      <div className="track-timeline">
        {days.map((g, gi) => (
          <div className="track-day" key={g.key}>
            <div className="track-day-head">
              <span className={`day-marker ${gi === 0 && !delivered ? "open" : ""}`} />
              <div>
                <small>{g.weekday}</small>
                <strong>{g.day}</strong>
              </div>
            </div>
            <ul>
              {g.items.map((e) => (
                <li key={e.id}>
                  <small>
                    {formatTrackingTime(e.occurredAt)}
                    {e.location ? ` | ${e.location}` : ""}
                  </small>
                  <strong>{e.description}</strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );

  const eventLog =
    events.length === 0 ? (
      <p className="track-empty">No events yet.</p>
    ) : (
      <table className="track-log">
        <thead>
          <tr>
            <th>Time</th>
            <th>Status update</th>
            <th>Location</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={e.id}>
              <td>
                <strong>{formatTrackingDay(e.occurredAt)}</strong>
                <br />
                {formatTrackingTime(e.occurredAt)}
              </td>
              <td>{e.description}</td>
              <td>{e.location ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );

  return (
    <article className={`track-card ${exception ? "exception" : ""} ${delivered ? "delivered" : ""}`}>
      <div className="track-card-top">
        <div className="track-meta">
          <p>
            Tracking code: <strong>{shipment.trackingNumber}</strong>
          </p>
          <p>
            This shipment is handled by: <strong>Vora Cargo {serviceLabel(shipment.service)}</strong>
          </p>
          <a className="track-link" href={`mailto:dispatch@voracargo.com?subject=${encodeURIComponent(`Shipment ${shipment.trackingNumber}`)}`}>
            Customer service ↗
          </a>
        </div>
        <PrintButton>
          <Printer size={14} /> Print
        </PrintButton>
      </div>

      <div className="track-headline">
        <h2 className={exception ? "warn" : ""}>
          {exception ? <CircleAlert size={20} /> : delivered ? <Check size={20} /> : null}
          {latest?.description ?? status.label}
        </h2>
        {latest && (
          <p>
            <span className="dot" /> <strong>Last update:</strong> {formatTrackingDateTime(latest.occurredAt)}
            {latest.location ? `, ${latest.location}` : ""}
          </p>
        )}
        {!delivered && !exception && (shipment.estimatedDelivery || shipment.estimatedDeliveryEnd) && (
          <p className="eta">
            <Clock size={14} /> Estimated delivery: {formatDateRange(shipment.estimatedDelivery, shipment.estimatedDeliveryEnd)}
          </p>
        )}
      </div>

      <div className="track-bar-wrap">
        <p>
          Origin: <strong>{shipment.origin}</strong>
        </p>
        <div className={`track-bar ${exception ? "warn" : ""}`} aria-label={`Progress: ${status.label}`}>
          <div className="fill" style={{ width: `${pct}%` }} />
          {PROGRESS_STEPS.map((s) => (
            <span
              key={s.value}
              className={`node ${s.step <= reached ? "done" : ""}`}
              style={{ left: `${(s.step / total) * 100}%` }}
              title={s.label}
            >
              {s.step <= reached ? <Check size={10} /> : null}
            </span>
          ))}
        </div>
        <p className="right">
          Destination: <strong>{shipment.destination}</strong>
        </p>
        <ol className="track-steps">
          {PROGRESS_STEPS.map((s) => (
            <li key={s.value} className={s.step < reached ? "done" : s.step === reached ? "current" : ""}>
              {s.short}
            </li>
          ))}
        </ol>
      </div>

      <TrackingTabs
        tabs={[
          { id: "details", label: "Shipment details", icon: <FileText size={14} />, content: details },
          { id: "route", label: "Route details", icon: <Route size={14} />, content: routeDetails },
          { id: "timeline", label: "Shipment timeline", icon: <Clock size={14} />, content: timeline },
          { id: "log", label: "Event log", icon: <List size={14} />, content: eventLog },
        ]}
      />

      <p className="track-foot">
        <Truck size={14} /> Times are shown in {process.env.NEXT_PUBLIC_TIMEZONE || "America/Chicago"} local time.
      </p>
    </article>
  );
}
