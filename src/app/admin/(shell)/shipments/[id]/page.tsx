import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Download, ExternalLink, Mail, Trash2, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatDate, formatDateRange, formatDateTime, formatMoney, formatTrackingDateTime, toDateInput } from "@/lib/format";
import { formatTrackingNumber, shipmentStatus, trackingUrl } from "@/lib/tracking";
import { documentTypeLabel } from "@/lib/documents";
import { ServiceBadge } from "@/components/admin/StatusBadge";
import { DocBadge, InvoiceBadge, ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";
import { ShipmentForm } from "@/components/admin/ShipmentForm";
import { TrackingEventForm } from "@/components/admin/TrackingEventForm";
import { LegForm } from "@/components/admin/LegForm";
import { CopyButton } from "@/components/admin/CopyButton";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { DocumentRequestForm } from "@/components/admin/DocumentRequestForm";
import { InvoiceForm } from "@/components/admin/InvoiceForm";
import { DocumentUpload } from "@/components/DocumentUpload";
import {
  deleteDocumentAction,
  deleteLegAction,
  deleteShipmentAction,
  deleteTrackingEventAction,
  setDocumentStatusAction,
  setInvoiceStatusAction,
} from "@/app/admin/actions";

export const metadata: Metadata = { title: "Shipment" };

export default async function ShipmentDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const me = await requirePermission("shipments");
  const canManage = hasPermission(me.permissions, "shipments.manage");
  const canBill = hasPermission(me.permissions, "billing");
  const { id: idParam } = await params;
  const { created } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const [s, customers] = await Promise.all([
    prisma.shipment.findUnique({
      where: { id },
      include: {
        events: { orderBy: { occurredAt: "desc" } },
        legs: { orderBy: { sequence: "asc" } },
        documents: { orderBy: [{ status: "asc" }, { createdAt: "desc" }] },
        invoices: { orderBy: { issuedAt: "desc" } },
        quote: { select: { id: true, reference: true, priceFreight: true, priceCustoms: true, priceDelivery: true } },
        customer: { select: { id: true, name: true, company: true, verified: true } },
      },
    }),
    prisma.customer.findMany({ where: { active: true }, orderBy: { company: "asc" }, select: { id: true, name: true, company: true, email: true } }),
  ]);
  if (!s) notFound();

  const url = trackingUrl(s.trackingNumber);
  const pretty = formatTrackingNumber(s.trackingNumber);
  const back = `/admin/shipments/${s.id}`;
  const mailBody = `Hello${s.contactName ? ` ${s.contactName}` : ""},\n\nYour shipment with Vora Cargo is booked.\n\nTracking number: ${pretty}\nTrack it here: ${url}\n\n${s.origin} → ${s.destination}${s.estimatedDelivery ? `\nEstimated arrival: ${formatDateRange(s.estimatedDelivery, s.estimatedDeliveryEnd)}` : ""}\n\nPlease upload your commercial invoice and packing list in My Vora Cargo so we can lodge the customs declaration.\n\nThank you,\nVora Cargo Dispatch`;
  const mailto = s.contactEmail ? `mailto:${s.contactEmail}?subject=${encodeURIComponent(`Your Vora Cargo tracking number ${pretty}`)}&body=${encodeURIComponent(mailBody)}` : null;

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/shipments" aria-label="Back to shipments">
            <ArrowLeft size={15} />
          </Link>
          <h1>{pretty}</h1>
          <ShipmentStatusBadge status={s.status} />
          <ServiceBadge service={s.mode} />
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

          <section className="a-card plain" id="documents">
            <div className="card-head">
              <h2>Documents</h2>
              <span className="meta" style={{ color: "#616161", fontSize: 12 }}>
                {s.documents.filter((d) => d.status === "UPLOADED").length} to review
              </span>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 14 }}>
              {s.documents.length === 0 ? (
                <p style={{ color: "#616161", margin: 0 }}>No documents yet.</p>
              ) : (
                <ul className="a-events">
                  {s.documents.map((d) => (
                    <li key={d.id} style={{ gridTemplateColumns: "1fr auto" }}>
                      <div>
                        <strong>{d.title}</strong> <DocBadge status={d.status} />
                        <small>
                          {documentTypeLabel(d.type)}
                          {d.fileName ? ` · ${d.fileName}` : ""}
                          {d.neededBy ? ` · needed by ${formatDate(d.neededBy, { timeZone: "UTC" })}` : ""}
                          {d.note ? ` · ${d.note}` : ""}
                          {d.storedName ? ` · ${d.uploadedByStaff ? "uploaded by staff" : "uploaded by customer"} ${formatDate(d.updatedAt)}` : ""}
                        </small>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        {d.storedName && (
                          <a className="a-btn sm" href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer">
                            <Download size={13} /> Open
                          </a>
                        )}
                        {canManage && d.storedName && d.status !== "APPROVED" && (
                          <form action={setDocumentStatusAction.bind(null, s.id, d.id, "APPROVED", undefined)}>
                            <button className="a-btn sm" type="submit" title="Approve">
                              <Check size={13} /> Approve
                            </button>
                          </form>
                        )}
                        {canManage && d.storedName && d.status !== "REJECTED" && (
                          <form action={setDocumentStatusAction.bind(null, s.id, d.id, "REJECTED", "Please upload a clearer / complete copy")}>
                            <button className="a-btn sm" type="submit" title="Ask for a new copy">
                              <X size={13} /> Reject
                            </button>
                          </form>
                        )}
                        {canManage && (
                          <form action={deleteDocumentAction.bind(null, s.id, d.id)}>
                            <button type="submit" title="Delete" aria-label="Delete document" style={{ background: "transparent", border: 0, color: "#8a8a8a", cursor: "pointer" }}>
                              <Trash2 size={14} />
                            </button>
                          </form>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {canManage && (
                <div className="a-kv" style={{ gap: 14 }}>
                  <div>
                    <h3 style={{ marginBottom: 6 }}>Upload a document for the customer</h3>
                    <DocumentUpload shipmentId={s.id} defaultType="BILL_OF_LADING" compact admin />
                  </div>
                  <div>
                    <h3 style={{ marginBottom: 6 }}>Request a document from the customer</h3>
                    <DocumentRequestForm shipmentId={s.id} />
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="a-card plain" id="invoices">
            <div className="card-head">
              <h2>Invoices</h2>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 14 }}>
              {s.invoices.length === 0 ? (
                <p style={{ color: "#616161", margin: 0 }}>No invoices yet.</p>
              ) : (
                <ul className="a-events">
                  {s.invoices.map((inv) => (
                    <li key={inv.id}>
                      <div>
                        <strong>{inv.number}</strong> <InvoiceBadge status={inv.status} /> <strong style={{ marginLeft: 8 }}>{formatMoney(inv.total, inv.currency)}</strong>
                        <small>
                          Issued {formatDate(inv.issuedAt)}
                          {inv.dueDate ? ` · due ${formatDate(inv.dueDate, { timeZone: "UTC" })}` : ""}
                          {inv.paymentRef ? ` · customer ref: ${inv.paymentRef}` : ""}
                          {inv.paidAt ? ` · paid ${formatDate(inv.paidAt)}` : ""}
                        </small>
                      </div>
                      {canBill && inv.status !== "PAID" && inv.status !== "CANCELLED" && (
                        <div style={{ display: "flex", gap: 6 }}>
                          <form action={setInvoiceStatusAction.bind(null, inv.id, "PAID", back)}>
                            <button className="a-btn sm" type="submit">
                              <Check size={13} /> Mark paid
                            </button>
                          </form>
                          <form action={setInvoiceStatusAction.bind(null, inv.id, "CANCELLED", back)}>
                            <button className="a-btn sm" type="submit">
                              Cancel
                            </button>
                          </form>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canBill && (
                <div>
                  <h3 style={{ marginBottom: 6 }}>Issue an invoice</h3>
                  <InvoiceForm
                    shipmentId={s.id}
                    defaults={{ freight: s.quote?.priceFreight?.toString(), customs: s.quote?.priceCustoms?.toString(), delivery: s.quote?.priceDelivery?.toString() }}
                  />
                </div>
              )}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Route legs</h2>
              <span className="meta" style={{ color: "#616161", fontSize: 12 }}>
                Vessel, flight or truck runs shown on the tracking page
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
                          {l.estimatedDeparture ? `Dep ${formatTrackingDateTime(l.estimatedDeparture)}` : "Dep —"} · {l.estimatedArrival ? `Arr ${formatTrackingDateTime(l.estimatedArrival)}` : "Arr —"}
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
                  customers={customers}
                  values={{
                    ...s,
                    volumeCbm: s.volumeCbm?.toString() ?? null,
                    shipDate: toDateInput(s.shipDate),
                    estimatedDelivery: toDateInput(s.estimatedDelivery),
                    estimatedDeliveryEnd: toDateInput(s.estimatedDeliveryEnd),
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
                    <dt>Estimated arrival</dt>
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
            </div>
          </section>

          {canManage && s.status !== "DELIVERED" && s.status !== "CANCELLED" && (
            <section className="a-card plain">
              <div className="card-head">
                <h2>Add milestone</h2>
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
              {s.quote ? <Link href={`/admin/quotes/${s.quote.id}`}>Quote {s.quote.reference}</Link> : <span style={{ color: "#8a8a8a" }}>Not linked to a quote</span>}
              {s.customer ? (
                <Link href={`/admin/customers/${s.customer.id}`}>
                  {s.customer.company ?? s.customer.name} {s.customer.verified ? "(verified)" : "(unverified)"}
                </Link>
              ) : (
                <span style={{ color: "#8a8a8a" }}>No customer account linked</span>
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
