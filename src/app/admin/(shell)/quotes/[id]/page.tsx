import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Mail, Phone, Truck } from "lucide-react";
import { formatTrackingNumber } from "@/lib/tracking";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { STATUS_OPTIONS } from "@/lib/validation";
import { ServiceBadge, StatusBadge } from "@/components/admin/StatusBadge";
import { deleteQuoteAction, updateQuoteAction } from "@/app/admin/actions";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const metadata: Metadata = { title: "Quote request" };

export default async function QuoteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const me = await requirePermission("quotes");
  const canManage = hasPermission(me.permissions, "quotes.manage");
  const { id: idParam } = await params;
  const { saved, error } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const q = await prisma.quoteRequest.findUnique({
    where: { id },
    include: { shipments: { orderBy: { createdAt: "desc" }, select: { id: true, trackingNumber: true, status: true } } },
  });
  if (!q) notFound();
  const canShip = hasPermission(me.permissions, "shipments.manage");

  const update = updateQuoteAction.bind(null, q.id);
  const remove = deleteQuoteAction.bind(null, q.id);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/quotes" aria-label="Back to quotes">
            <ArrowLeft size={15} />
          </Link>
          <h1>{q.reference}</h1>
          <StatusBadge status={q.status} />
          <ServiceBadge service={q.service} />
        </div>
        <span className="meta">Received {formatDateTime(q.createdAt)}</span>
      </div>

      {saved && <div className="a-flash">Changes saved.</div>}
      {error && <div className="a-flash error">Couldn&rsquo;t save — check the values and try again.</div>}

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Load details</h2>
            </div>
            <div className="card-body">
              <div className="a-lane">
                <div className="stop">
                  <small>Pickup</small>
                  <strong>{q.origin}</strong>
                </div>
                <ArrowRight size={18} />
                <div className="stop">
                  <small>Delivery</small>
                  <strong>{q.destination}</strong>
                </div>
              </div>
              <dl className="a-kv">
                <div>
                  <dt>Commodity</dt>
                  <dd>{q.commodity}</dd>
                </div>
                <div>
                  <dt>Preferred pickup date</dt>
                  <dd>{q.pickupDate ? formatDate(q.pickupDate, { timeZone: "UTC" }) : "Flexible"}</dd>
                </div>
                <div>
                  <dt>Total weight</dt>
                  <dd>{q.weightLbs ? `${formatNumber(q.weightLbs)} lb` : "—"}</dd>
                </div>
                <div>
                  <dt>Pallets</dt>
                  <dd>{q.palletCount ? formatNumber(q.palletCount) : "—"}</dd>
                </div>
                <div className="wide">
                  <dt>Additional details</dt>
                  <dd style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>{q.notes || "—"}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Internal notes</h2>
            </div>
            <form className="card-body a-form" action={update}>
              <input type="hidden" name="status" value={q.status} />
              <label htmlFor="adminNotes">Visible to the team only</label>
              <textarea
                id="adminNotes"
                name="adminNotes"
                className="a-textarea"
                rows={5}
                defaultValue={q.adminNotes ?? ""}
                placeholder="Rate offered, carrier assigned, call notes…"
                maxLength={5000}
                readOnly={!canManage}
              />
              {canManage && (
                <div className="row">
                  <button className="a-btn primary" type="submit">
                    Save notes
                  </button>
                </div>
              )}
            </form>
          </section>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Shipment &amp; tracking</h2>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 10 }}>
              {q.shipments.length === 0 ? (
                <p style={{ color: "#616161", margin: 0 }}>No shipment yet. Creating one generates a tracking number and public tracking link for the customer.</p>
              ) : (
                <ul className="a-events">
                  {q.shipments.map((s) => (
                    <li key={s.id}>
                      <div>
                        <Link href={`/admin/shipments/${s.id}`} style={{ fontWeight: 650 }}>
                          {formatTrackingNumber(s.trackingNumber)}
                        </Link>{" "}
                        <ShipmentStatusBadge status={s.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {canShip && (
                <Link className="a-btn primary" href={`/admin/shipments/new?quote=${q.id}`} style={{ justifySelf: "start" }}>
                  <Truck size={14} /> {q.shipments.length ? "Create another shipment" : "Create shipment & tracking number"}
                </Link>
              )}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Status</h2>
            </div>
            <form className="card-body a-form" action={update}>
              <label htmlFor="status">Pipeline stage</label>
              <select id="status" name="status" className="a-select" defaultValue={q.status} disabled={!canManage}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              {canManage ? (
                <div className="row">
                  <button className="a-btn primary" type="submit">
                    Update status
                  </button>
                </div>
              ) : (
                <p style={{ color: "#8a8a8a", fontSize: 12, margin: 0 }}>Your role can view quotes but not change them.</p>
              )}
            </form>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Customer</h2>
            </div>
            <div className="card-body a-contact">
              <strong>{q.contactName}</strong>
              <span style={{ display: "flex", gap: 8, alignItems: "center", color: "#616161" }}>
                <Building2 size={14} /> {q.company}
              </span>
              <a href={`mailto:${q.email}?subject=${encodeURIComponent(`Vora Cargo quote ${q.reference}`)}`}>
                <Mail size={14} /> {q.email}
              </a>
              <a href={`tel:${q.phone.replace(/[^\d+]/g, "")}`}>
                <Phone size={14} /> {q.phone}
              </a>
              <span className="muted" style={{ fontSize: 12, color: "#8a8a8a" }}>
                Contact consent: {q.consent ? "given" : "not given"}
              </span>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Timeline</h2>
            </div>
            <div className="card-body a-timeline">
              <div>
                <span className="dot" />
                <span>
                  Request submitted via online form
                  <br />
                  {formatDateTime(q.createdAt)}
                </span>
              </div>
              {q.updatedAt.getTime() - q.createdAt.getTime() > 1000 && (
                <div>
                  <span className="dot" />
                  <span>
                    Last updated
                    <br />
                    {formatDateTime(q.updatedAt)}
                  </span>
                </div>
              )}
            </div>
          </section>

          {canManage && (
            <form action={remove}>
              <DeleteButton />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
