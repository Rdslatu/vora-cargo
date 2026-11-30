import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mail, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatDateRange, formatDateTime, formatTrackingDateTime } from "@/lib/format";
import { formatTrackingNumber, shipmentStatus, trackingUrl } from "@/lib/tracking";
import { ServiceBadge } from "@/components/admin/StatusBadge";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";
import { ShipmentForm } from "@/components/admin/ShipmentForm";
import { TrackingEventForm } from "@/components/admin/TrackingEventForm";
import { LegForm } from "@/components/admin/LegForm";
import { CopyButton } from "@/components/admin/CopyButton";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { deleteLegAction, deleteShipmentAction, deleteTrackingEventAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Shipment" };

function ymd(d?: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export default async function ShipmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const me = await requirePermission("shipments");
  const canManage = hasPermission(me.permissions, "shipments.manage");
  const { id: idParam } = await params;
  const { created } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const s = await prisma.shipment.findUnique({
    where: { id },
    include: {
      events: { orderBy: { occurredAt: "desc" } },
      legs: { orderBy: { sequence: "asc" } },
      quote: { select: { id: true, reference: true } },
    },
  });
  if (!s) notFound();

  const url = trackingUrl(s.trackingNumber);
  const pretty = formatTrackingNumber(s.trackingNumber);
  const mailBody = `Hello${s.contactName ? ` ${s.contactName}` : ""},\n\nYour shipment with Vora Cargo is on its way.\n\nTracking number: ${pretty}\nTrack it here: ${url}\n\n${s.origin} → ${s.destination}${s.estimatedDelivery ? `\nEstimated delivery: ${formatDateRange(s.estimatedDelivery, s.estimatedDeliveryEnd)}` : ""}\n\nThank you,\nVora Cargo Dispatch`;
  const mailto = s.contactEmail
    ? `mailto:${s.contactEmail}?subject=${encodeURIComponent(`Your Vora Cargo tracking number ${pretty}`)}&body=${encodeURIComponent(mailBody)}`
    : null;

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/shipments" aria-label="Back to shipments">
            <ArrowLeft size={15} />
          </Link>
          <h1>{pretty}</h1>
          <ShipmentStatusBadge status={s.status} />
          <ServiceBadge service={s.service} />
        </div>
        <span className="meta">Created {formatDateTime(s.createdAt)}</span>
      </div>

      {created && (
        <div className="a-flash">
          Shipment created — tracking number <strong>{pretty}</strong> generated. Send the link to the customer.
        </div>
      )}

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Tracking history</h2>
              <span className="meta" style={{ color: "#616161", fontSize: 12 }}>
                {s.events.length} event{s.events.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="card-body">
              {s.events.length === 0 ? (
                <p style={{ color: "#616161" }}>No events yet.</p>
              ) : (
                <ul className="a-events">
                  {s.events.map((e) => (
                    <li key={e.id}>
                      <div>
                        <strong>{e.description}</strong> <ShipmentStatusBadge status={e.status} />
                        <small>
                          {formatTrackingDateTime(e.occurredAt)}
                          {e.location ? ` · ${e.location}` : ""}
                        </small>
                      </div>
                      {canManage && (
                        <form action={deleteTrackingEventAction.bind(null, s.id, e.id)}>
                          <button type="submit" title="Remove event" aria-label="Remove event">
                            <Trash2 size={14} />
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Route legs</h2>
              <span className="meta" style={{ color: "#616161", fontSize: 12 }}>
                Shown under “Route details” on the tracking page
              </span>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 14 }}>
              {s.legs.length > 0 && (
                <ul className="a-events">
                  {s.legs.map((l, i) => (
                    <li key={l.id}>
                      <div>
                        <strong>
                          Leg {i + 1}: {l.departurePoint} → {l.arrivalPoint}
                        </strong>
                        <small>
                          {l.carrierRef ? `${l.carrierRef} · ` : ""}
                          {l.estimatedDeparture ? `Dep ${formatTrackingDateTime(l.estimatedDeparture)}` : "Dep —"}
                          {" · "}
                          {l.estimatedArrival ? `Arr ${formatTrackingDateTime(l.estimatedArrival)}` : "Arr —"}
                        </small>
                      </div>
                      {canManage && (
                        <form action={deleteLegAction.bind(null, s.id, l.id)}>
                          <button type="submit" title="Remove leg" aria-label="Remove leg">
                            <Trash2 size={14} />
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canManage && <LegForm shipmentId={s.id} defaultFrom={s.legs.length ? s.legs[s.legs.length - 1].arrivalPoint : s.origin} defaultTo={s.destination} />}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Shipment details</h2>
            </div>
            <div className="card-body">
              {canManage ? (
                <ShipmentForm
                  id={s.id}
                  values={{
                    ...s,
                    shipDate: ymd(s.shipDate),
                    estimatedDelivery: ymd(s.estimatedDelivery),
                    estimatedDeliveryEnd: ymd(s.estimatedDeliveryEnd),
                  }}
                />
              ) : (
                <dl className="a-kv">
                  <div>
                    <dt>Shipper</dt>
                    <dd>{s.shipperName}</dd>
                  </div>
                  <div>
                    <dt>Lane</dt>
                    <dd>
                      {s.origin} → {s.destination}
                    </dd>
                  </div>
                  <div>
                    <dt>Estimated delivery</dt>
                    <dd>{formatDateRange(s.estimatedDelivery, s.estimatedDeliveryEnd)}</dd>
                  </div>
                  <div>
                    <dt>Contents</dt>
                    <dd>{s.description ?? "—"}</dd>
                  </div>
                </dl>
              )}
            </div>
          </section>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Tracking link</h2>
            </div>
            <div className="card-body">
              <div className="a-tracking-box">
                <span className="num">{pretty}</span>
                <a className="url" href={url} target="_blank" rel="noreferrer">
                  {url}
                </a>
                <div className="row">
                  <CopyButton text={s.trackingNumber} label="Copy number" />
                  <CopyButton text={url} label="Copy link" />
                  <a className="a-btn sm" href={url} target="_blank" rel="noreferrer">
                    <ExternalLink size={13} /> Open
                  </a>
                  {mailto && (
                    <a className="a-btn sm" href={mailto}>
                      <Mail size={13} /> Email customer
                    </a>
                  )}
                </div>
              </div>
              <p style={{ color: "#616161", fontSize: 12, marginTop: 10 }}>
                Customers can also enter the number at <code>/track</code>. JSON: <code>/api/track/{s.trackingNumber}</code>
              </p>
            </div>
          </section>

          {canManage && s.status !== "DELIVERED" && s.status !== "CANCELLED" && (
            <section className="a-card plain">
              <div className="card-head">
                <h2>Add tracking event</h2>
              </div>
              <div className="card-body">
                <TrackingEventForm shipmentId={s.id} currentStatus={s.status} lastLocation={s.events[0]?.location} />
              </div>
            </section>
          )}
          {canManage && (s.status === "DELIVERED" || s.status === "CANCELLED") && (
            <section className="a-card plain">
              <div className="card-head">
                <h2>Status</h2>
              </div>
              <div className="card-body" style={{ color: "#616161" }}>
                {shipmentStatus(s.status).description} Remove the last event to reopen the shipment.
              </div>
            </section>
          )}

          <section className="a-card plain">
            <div className="card-head">
              <h2>Links</h2>
            </div>
            <div className="card-body a-contact">
              {s.quote ? (
                <Link href={`/admin/quotes/${s.quote.id}`}>Quote {s.quote.reference}</Link>
              ) : (
                <span style={{ color: "#8a8a8a" }}>Not linked to a quote</span>
              )}
              {s.contactEmail && (
                <a href={`mailto:${s.contactEmail}`}>
                  <Mail size={14} /> {s.contactEmail}
                </a>
              )}
            </div>
          </section>

          {canManage && (
            <form action={deleteShipmentAction.bind(null, s.id)}>
              <DeleteButton label="Delete shipment" />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
