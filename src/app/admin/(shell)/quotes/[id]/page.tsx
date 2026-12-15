import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Mail, Phone, Truck, UserCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatCbm, formatDate, formatDateTime, formatKg, formatMoney, formatNumber, toDateInput } from "@/lib/format";
import { STATUS_OPTIONS, extraLabel, modeLabel, parseExtras } from "@/lib/validation";
import { formatTrackingNumber } from "@/lib/tracking";
import { ServiceBadge, StatusBadge } from "@/components/admin/StatusBadge";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";
import { PriceQuoteForm } from "@/components/admin/PriceQuoteForm";
import { deleteQuoteAction, updateQuoteAction } from "@/app/admin/actions";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const metadata: Metadata = { title: "Quote request" };

export default async function QuoteDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const me = await requirePermission("quotes");
  const canManage = hasPermission(me.permissions, "quotes.manage");
  const canShip = hasPermission(me.permissions, "shipments.manage");
  const { id: idParam } = await params;
  const { saved } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const q = await prisma.quoteRequest.findUnique({
    where: { id },
    include: { customer: true, shipments: { orderBy: { createdAt: "desc" }, select: { id: true, trackingNumber: true, status: true } } },
  });
  if (!q) notFound();
  const extras = parseExtras(q.extras);
  const update = updateQuoteAction.bind(null, q.id);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/quotes" aria-label="Back to quotes">
            <ArrowLeft size={15} />
          </Link>
          <h1>{q.reference}</h1>
          <StatusBadge status={q.status} />
          <ServiceBadge service={q.mode} />
        </div>
        <span className="meta">Received {formatDateTime(q.createdAt)}</span>
      </div>
      {saved && <div className="a-flash">Changes saved.</div>}

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Request</h2>
            </div>
            <div className="card-body">
              <div className="a-lane">
                <div className="stop">
                  <small>Pick up from</small>
                  <strong>{q.origin}</strong>
                </div>
                <ArrowRight size={18} />
                <div className="stop">
                  <small>Deliver to</small>
                  <strong>{q.destination}</strong>
                </div>
              </div>
              <dl className="a-kv">
                <div>
                  <dt>Mode</dt>
                  <dd>
                    {modeLabel(q.mode)}
                    {q.containerSize ? ` · ${q.containerSize}` : ""}
                  </dd>
                </div>
                <div>
                  <dt>Cargo ready on</dt>
                  <dd>{q.readyDate ? formatDate(q.readyDate, { timeZone: "UTC" }) : "Flexible"}</dd>
                </div>
                <div>
                  <dt>Cargo type</dt>
                  <dd>{q.cargoType}</dd>
                </div>
                <div>
                  <dt>Goods</dt>
                  <dd>{q.commodity}</dd>
                </div>
                <div>
                  <dt>Pieces</dt>
                  <dd>{q.pieces ? formatNumber(q.pieces) : "—"}</dd>
                </div>
                <div>
                  <dt>Weight</dt>
                  <dd>{formatKg(q.weightKg)}</dd>
                </div>
                <div>
                  <dt>Volume</dt>
                  <dd>{formatCbm(q.volumeCbm)}</dd>
                </div>
                <div>
                  <dt>Largest piece</dt>
                  <dd>{q.dimensions ?? "—"}</dd>
                </div>
                <div>
                  <dt>Dangerous goods</dt>
                  <dd>{q.hazardous ? "Yes" : "No"}</dd>
                </div>
                <div>
                  <dt>Extras</dt>
                  <dd>{extras.length ? extras.map(extraLabel).join(", ") : "None"}</dd>
                </div>
                <div className="wide">
                  <dt>Notes from the customer</dt>
                  <dd style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>{q.notes || "—"}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Price</h2>
              {q.priceTotal && <span className="a-badge BOOKED">{formatMoney(q.priceTotal, q.currency)}</span>}
            </div>
            <div className="card-body">
              {canManage ? (
                <PriceQuoteForm
                  quoteId={q.id}
                  values={{
                    priceFreight: q.priceFreight?.toString(),
                    priceCustoms: q.priceCustoms?.toString(),
                    priceDelivery: q.priceDelivery?.toString(),
                    currency: q.currency,
                    validUntil: toDateInput(q.validUntil),
                    nextDeparture: q.nextDeparture,
                    quoteNote: q.quoteNote,
                  }}
                />
              ) : (
                <p style={{ color: "#616161" }}>{q.priceTotal ? `Quoted ${formatMoney(q.priceTotal, q.currency)}.` : "Not priced yet."}</p>
              )}
              {!q.customer && (
                <p style={{ color: "#8a8a8a", fontSize: 12, marginTop: 10 }}>
                  This contact has no My Vora Cargo account, so they can&rsquo;t book online — email the price and create the shipment here when they confirm.
                </p>
              )}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Internal notes</h2>
            </div>
            <form className="card-body a-form" action={update}>
              <input type="hidden" name="status" value={q.status} />
              <textarea name="adminNotes" className="a-textarea" rows={4} defaultValue={q.adminNotes ?? ""} placeholder="Carrier rates, calls, decisions…" maxLength={5000} readOnly={!canManage} />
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
                <p style={{ color: "#616161", margin: 0 }}>
                  {q.customer && q.status === "QUOTED" ? "Waiting for the customer to accept the price in My Vora Cargo." : "No shipment yet."}
                </p>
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
                  <Truck size={14} /> {q.shipments.length ? "Create another shipment" : "Create shipment manually"}
                </Link>
              )}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Status</h2>
            </div>
            <form className="card-body a-form" action={update}>
              <select name="status" className="a-select" defaultValue={q.status} disabled={!canManage}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              {canManage && (
                <div className="row">
                  <button className="a-btn primary" type="submit">
                    Update status
                  </button>
                </div>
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
              {q.customer ? (
                <Link href={`/admin/customers/${q.customer.id}`} style={{ color: "#00527c" }}>
                  <UserCheck size={14} /> {q.customer.verified ? "Verified account" : "Account (not verified)"}
                </Link>
              ) : (
                <span style={{ color: "#8a8a8a", fontSize: 12 }}>No online account</span>
              )}
            </div>
          </section>

          {canManage && (
            <form action={deleteQuoteAction.bind(null, q.id)}>
              <DeleteButton />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
