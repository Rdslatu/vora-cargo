import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";
import { CustomerPasswordForm } from "@/components/admin/CustomerPasswordForm";
import { setCustomerFlagsAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("customers");
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const c = await prisma.customer.findUnique({
    where: { id },
    include: {
      shipments: { orderBy: { updatedAt: "desc" }, take: 20, include: { invoices: { where: { status: { in: ["ISSUED", "PAYMENT_PENDING"] } }, select: { total: true } } } },
      quotes: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!c) notFound();
  const outstanding = c.shipments.flatMap((s) => s.invoices).reduce((a, i) => a + Number(i.total), 0);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/customers" aria-label="Back to customers">
            <ArrowLeft size={15} />
          </Link>
          <h1>{c.company ?? c.name}</h1>
          {!c.active ? <span className="a-badge CLOSED">Closed</span> : c.verified ? <span className="a-badge BOOKED">Verified</span> : <span className="a-badge REVIEWING">Unverified</span>}
        </div>
        <span className="meta">Registered {formatDateTime(c.createdAt)}</span>
      </div>

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Shipments</h2>
              <span className="meta" style={{ color: "#616161", fontSize: 12 }}>
                {outstanding > 0 ? `${formatMoney(outstanding)} outstanding` : "Nothing outstanding"}
              </span>
            </div>
            {c.shipments.length === 0 ? (
              <div className="a-empty">No shipments yet.</div>
            ) : (
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Tracking</th>
                    <th>Lane</th>
                    <th>Status</th>
                    <th className="hide-sm">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {c.shipments.map((s) => (
                    <tr key={s.id}>
                      <td className="ref">
                        <Link href={`/admin/shipments/${s.id}`}>{formatTrackingNumber(s.trackingNumber)}</Link>
                      </td>
                      <td className="muted">
                        {s.origin} → {s.destination}
                      </td>
                      <td>
                        <ShipmentStatusBadge status={s.status} />
                      </td>
                      <td className="hide-sm muted">{formatDate(s.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Quotes</h2>
            </div>
            {c.quotes.length === 0 ? (
              <div className="a-empty">No quotes yet.</div>
            ) : (
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Lane</th>
                    <th>Status</th>
                    <th className="num">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {c.quotes.map((q) => (
                    <tr key={q.id}>
                      <td className="ref">
                        <Link href={`/admin/quotes/${q.id}`}>{q.reference}</Link>
                      </td>
                      <td className="muted">
                        {q.origin} → {q.destination}
                      </td>
                      <td>
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="num">{q.priceTotal ? formatMoney(q.priceTotal, q.currency) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Contact</h2>
            </div>
            <div className="card-body a-contact">
              <strong>{c.name}</strong>
              <a href={`mailto:${c.email}`}>
                <Mail size={14} /> {c.email}
              </a>
              {c.phone && (
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>
                  <Phone size={14} /> {c.phone}
                </a>
              )}
              <span style={{ color: "#8a8a8a", fontSize: 12 }}>Last login: {c.lastLoginAt ? formatDateTime(c.lastLoginAt) : "never"}</span>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Account status</h2>
            </div>
            <div className="card-body" style={{ display: "grid", gap: 8 }}>
              <p style={{ color: "#616161", margin: 0 }}>Verified customers see confirmed prices instantly and can book online.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {!c.verified ? (
                  <form action={setCustomerFlagsAction.bind(null, c.id, true, true)}>
                    <button className="a-btn primary" type="submit">
                      Verify account
                    </button>
                  </form>
                ) : (
                  <form action={setCustomerFlagsAction.bind(null, c.id, false, c.active)}>
                    <button className="a-btn" type="submit">
                      Remove verification
                    </button>
                  </form>
                )}
                {c.active ? (
                  <form action={setCustomerFlagsAction.bind(null, c.id, c.verified, false)}>
                    <button className="a-btn danger" type="submit">
                      Close account
                    </button>
                  </form>
                ) : (
                  <form action={setCustomerFlagsAction.bind(null, c.id, c.verified, true)}>
                    <button className="a-btn" type="submit">
                      Reopen account
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Reset password</h2>
            </div>
            <div className="card-body">
              <CustomerPasswordForm customerId={c.id} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
