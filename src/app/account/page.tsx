import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateRange, formatMoney, greeting } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { modeGroup } from "@/lib/validation";
import { PortalShell } from "@/components/PortalShell";
import { ShipmentPill } from "@/components/StatusPill";
import { ModeIcon } from "@/components/ServiceIcon";

export const metadata: Metadata = { title: "My Vora Cargo", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountHome() {
  const me = await requireCustomer("/account");

  const [shipments, docsNeeded, invoicesDue, openQuotes] = await Promise.all([
    prisma.shipment.findMany({
      where: { customerId: me.id },
      orderBy: { updatedAt: "desc" },
      take: 8,
      include: { documents: { where: { status: { in: ["REQUESTED", "REJECTED"] } }, select: { id: true } } },
    }),
    prisma.document.findMany({
      where: { shipment: { customerId: me.id }, status: { in: ["REQUESTED", "REJECTED"] } },
      include: { shipment: { select: { id: true, trackingNumber: true } } },
      orderBy: { neededBy: "asc" },
      take: 5,
    }),
    prisma.invoice.findMany({
      where: { shipment: { customerId: me.id }, status: { in: ["ISSUED", "PAYMENT_PENDING"] } },
      include: { shipment: { select: { id: true, trackingNumber: true } } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.quoteRequest.count({ where: { customerId: me.id, status: { in: ["NEW", "REVIEWING", "QUOTED"] } } }),
  ]);

  const inTransit = shipments.filter((s) => ["CARGO_RECEIVED", "DEPARTED", "ARRIVED", "CUSTOMS_CLEARED", "OUT_FOR_DELIVERY"].includes(s.status)).length;
  const first = me.name.split(" ")[0];

  return (
    <PortalShell customer={me} title={`${greeting()} ${first}`.replace("!", ",")}>
      <div className="kpis">
        <Link href="/account/shipments">
          <strong>{inTransit}</strong>
          <span>Shipments in transit</span>
        </Link>
        <Link href="/account/shipments?filter=action" className={docsNeeded.length ? "warn" : ""}>
          <strong>{docsNeeded.length}</strong>
          <span>Need your documents</span>
        </Link>
        <Link href="/account/invoices" className={invoicesDue.length ? "warn" : ""}>
          <strong>{invoicesDue.length}</strong>
          <span>Invoices due</span>
        </Link>
        <Link href="/account/quotes">
          <strong>{openQuotes}</strong>
          <span>Open quotes</span>
        </Link>
      </div>

      <div className="portal-section">
        <div className="section-head">
          <h2>Your shipments</h2>
          <Link className="link-ul" href="/account/shipments">
            View all
          </Link>
        </div>
        {shipments.length === 0 ? (
          <div className="empty">
            <strong>No shipments yet</strong>Accept a quote to create your first booking, or{" "}
            <Link href="/quote" className="link-ul">
              get a price
            </Link>
            .
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Route</th>
                  <th>Mode</th>
                  <th>Status</th>
                  <th>ETA</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {shipments.map((s) => {
                  const needs = s.documents.length > 0;
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{formatTrackingNumber(s.trackingNumber)}</strong>
                      </td>
                      <td>
                        {s.origin.split(",")[0]} to {s.destination.split(",")[0]}
                      </td>
                      <td>
                        <span className="mode">
                          <ModeIcon mode={s.mode} size={18} /> {modeGroup(s.mode)}
                        </span>
                      </td>
                      <td>
                        <ShipmentPill status={s.status} docsNeeded={needs} />
                      </td>
                      <td>{s.status === "DELIVERED" ? formatDate(s.deliveredAt) : formatDateRange(s.estimatedDelivery, s.estimatedDeliveryEnd)}</td>
                      <td style={{ textAlign: "right" }}>
                        <Link className="btn outline" href={`/account/shipments/${s.id}${needs ? "#documents" : ""}`}>
                          {needs ? "Upload" : s.status === "DELIVERED" ? "Details" : "Track"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        <div className="portal-section">
          <div className="section-head">
            <h2>Action needed</h2>
          </div>
          {docsNeeded.length === 0 ? (
            <div className="empty">
              <strong>Nothing to do</strong>We&rsquo;ll list documents here when customs needs them.
            </div>
          ) : (
            <div className="action-list">
              {docsNeeded.map((d) => (
                <div key={d.id}>
                  <div>
                    <strong>
                      {d.title} for {formatTrackingNumber(d.shipment.trackingNumber)}
                    </strong>
                    <small>{d.neededBy ? `Needed for customs by ${formatDate(d.neededBy, { timeZone: "UTC" })}` : "Needed for customs"}</small>
                  </div>
                  <Link className="btn primary sm" href={`/account/shipments/${d.shipment.id}#documents`}>
                    Upload
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="portal-section">
          <div className="section-head">
            <h2>Invoices</h2>
            <Link className="link-ul" href="/account/invoices">
              View all
            </Link>
          </div>
          {invoicesDue.length === 0 ? (
            <div className="empty">
              <strong>No invoices due</strong>You&rsquo;re all paid up.
            </div>
          ) : (
            <div className="action-list">
              {invoicesDue.map((inv) => (
                <div key={inv.id}>
                  <div>
                    <strong>
                      {inv.number} for {formatTrackingNumber(inv.shipment.trackingNumber)}
                    </strong>
                    <small>{inv.dueDate ? `Due ${formatDate(inv.dueDate, { timeZone: "UTC" })}` : "Due on receipt"}</small>
                  </div>
                  <span className="amount">{formatMoney(inv.total, inv.currency)}</span>
                  <Link className="btn primary sm" href={`/account/invoices/${inv.id}`}>
                    {inv.status === "PAYMENT_PENDING" ? "View" : "Pay"}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
