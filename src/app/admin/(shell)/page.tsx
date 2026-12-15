import Link from "next/link";
import { ArrowRight, ArrowUp, FileText, Inbox, MessageSquare, Receipt, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatMoney, formatNumber, greeting, timeAgo } from "@/lib/format";
import { MODE_OPTIONS } from "@/lib/validation";
import { formatTrackingNumber } from "@/lib/tracking";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";

function Spark({ points }: { points: number[] }) {
  const max = Math.max(1, ...points);
  const pts = points.map((p, i) => `${(i / Math.max(1, points.length - 1)) * 36},${14 - (p / max) * 12 - 1}`).join(" ");
  return (
    <svg className="a-spark" viewBox="0 0 36 14" aria-hidden="true">
      <polyline points={pts} />
    </svg>
  );
}

export default async function AdminHome() {
  const me = await requirePermission("dashboard");
  const since = new Date(Date.now() - 30 * 86400_000);

  const [quotes30, newQuotes, quoted, inTransit, docsPending, invoicesDue, messages, byMode, recentQuotes, recentShipments, daily] = await Promise.all([
    prisma.quoteRequest.count({ where: { createdAt: { gte: since } } }),
    prisma.quoteRequest.count({ where: { status: "NEW" } }),
    prisma.quoteRequest.count({ where: { status: "QUOTED" } }),
    prisma.shipment.count({ where: { status: { in: ["CARGO_RECEIVED", "DEPARTED", "ARRIVED", "CUSTOMS_CLEARED", "OUT_FOR_DELIVERY"] } } }),
    prisma.document.count({ where: { status: "UPLOADED" } }),
    prisma.invoice.findMany({ where: { status: { in: ["ISSUED", "PAYMENT_PENDING"] } }, select: { total: true, status: true } }),
    prisma.contactMessage.count({ where: { handled: false } }),
    prisma.quoteRequest.groupBy({ by: ["mode"], _count: { _all: true } }),
    prisma.quoteRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, reference: true, company: true, origin: true, destination: true, status: true, createdAt: true } }),
    prisma.shipment.findMany({ orderBy: { updatedAt: "desc" }, take: 5, select: { id: true, trackingNumber: true, shipperName: true, origin: true, destination: true, status: true, updatedAt: true } }),
    prisma.quoteRequest.findMany({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } }, select: { createdAt: true } }),
  ]);

  const buckets = Array.from({ length: 7 }, () => 0);
  for (const d of daily) buckets[6 - Math.min(6, Math.floor((Date.now() - d.createdAt.getTime()) / 86400_000))]++;
  const outstanding = invoicesDue.reduce((a, i) => a + Number(i.total), 0);
  const pendingMatch = invoicesDue.filter((i) => i.status === "PAYMENT_PENDING").length;
  const modeCounts = MODE_OPTIONS.map((m) => ({ ...m, count: byMode.find((b) => b.mode === m.value)?._count._all ?? 0 }));
  const maxMode = Math.max(1, ...modeCounts.map((m) => m.count));

  return (
    <>
      <div className="a-stats-row">
        <div className="scope">
          All channels
          <strong>Last 30 days</strong>
        </div>
        <div className="a-stats">
          <div className="a-stat">
            <span>Quote requests</span>
            <strong>
              {formatNumber(quotes30)} <Spark points={buckets} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Awaiting price</span>
            <strong>
              <Link href="/admin/quotes?status=NEW">{formatNumber(newQuotes)}</Link> <Spark points={[1, 2, 1, 3, 2, 3, 2]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>In transit</span>
            <strong>
              <Link href="/admin/shipments">{formatNumber(inTransit)}</Link> <Spark points={[1, 2, 2, 3, 2, 3, 3]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Outstanding</span>
            <strong>
              <Link href="/admin/invoices">{formatMoney(outstanding)}</Link>
            </strong>
          </div>
        </div>
      </div>

      <div className="a-greeting">
        <p>{greeting()}</p>
        <h1>Let&rsquo;s keep the freight moving.</h1>
      </div>

      <div className="a-ask">
        <form action="/admin/shipments" method="get">
          <Truck size={18} className="lead" />
          <input name="q" placeholder="Search shipments by tracking number, shipper, container, reference…" aria-label="Search shipments" />
          <button type="submit" aria-label="Search">
            <ArrowUp size={16} />
          </button>
        </form>
      </div>
      <div className="a-chips">
        <Link className="a-chip" href="/admin/quotes?status=NEW">
          Price new requests <span className="count">{newQuotes}</span>
        </Link>
        <Link className="a-chip" href="/admin/shipments?docs=pending">
          Review uploaded documents <span className="count">{docsPending}</span>
        </Link>
        <Link className="a-chip" href="/admin/invoices?status=PAYMENT_PENDING">
          Match payments <span className="count">{pendingMatch}</span>
        </Link>
        <Link className="a-chip" href="/admin/messages">
          Answer messages <span className="count">{messages}</span>
        </Link>
      </div>

      <div className="a-cards">
        <div className="a-card has-art">
          <div className="kicker">
            <Inbox size={14} /> Quotes
          </div>
          <h2>{newQuotes === 0 ? "Inbox is clear" : `${newQuotes} request${newQuotes === 1 ? "" : "s"} waiting for a price`}</h2>
          <p>{quoted} quoted and waiting for the customer to book.</p>
          <Link className="a-btn" href="/admin/quotes?status=NEW">
            Open quotes
          </Link>
          <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
            <rect x="20" y="40" width="70" height="50" rx="6" fill="#e1edff" />
            <rect x="20" y="40" width="70" height="14" rx="6" fill="#3a84ef" />
            <rect x="32" y="64" width="46" height="6" rx="3" fill="#fff" />
            <rect x="32" y="76" width="30" height="6" rx="3" fill="#fff" />
          </svg>
        </div>

        <div className="a-card has-art">
          <div className="kicker">Mode mix</div>
          <h2>What customers are asking for</h2>
          <div className="a-bars">
            {modeCounts.map((m) => (
              <div className="a-bar" key={m.value}>
                <span>{m.short}</span>
                <div className="track">
                  <div className="fill" style={{ width: `${(m.count / maxMode) * 100}%` }} />
                </div>
                <span className="val">{m.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="a-card has-art">
          <div className="kicker">
            <FileText size={14} /> Documents &amp; billing
          </div>
          <h2>{docsPending} document{docsPending === 1 ? "" : "s"} to review</h2>
          <p>
            {formatMoney(outstanding)} outstanding across {invoicesDue.length} invoice{invoicesDue.length === 1 ? "" : "s"}
            {pendingMatch ? `, ${pendingMatch} reported as paid` : ""}.
          </p>
          <Link className="a-btn" href="/admin/invoices">
            Open invoices
          </Link>
          <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
            <rect x="30" y="30" width="64" height="76" rx="8" fill="#e3e3e3" />
            <rect x="40" y="42" width="44" height="8" rx="4" fill="#fff" />
            <rect x="40" y="56" width="44" height="8" rx="4" fill="#fff" />
            <rect x="40" y="88" width="30" height="10" rx="5" fill="#3a84ef" />
          </svg>
        </div>

        {hasPermission(me.permissions, "quotes") && (
          <div className="a-card plain span-3">
            <div className="card-head">
              <h2>Recent quote requests</h2>
              <Link className="a-btn sm" href="/admin/quotes">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {recentQuotes.length === 0 ? (
              <div className="a-empty">
                <Inbox size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
                <strong>No quote requests yet</strong>
              </div>
            ) : (
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Company</th>
                    <th className="hide-sm">Lane</th>
                    <th>Status</th>
                    <th className="hide-sm">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {recentQuotes.map((q) => (
                    <tr key={q.id}>
                      <td className="ref">
                        <Link href={`/admin/quotes/${q.id}`}>{q.reference}</Link>
                      </td>
                      <td>{q.company}</td>
                      <td className="hide-sm muted">
                        {q.origin} → {q.destination}
                      </td>
                      <td>
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="hide-sm muted">{timeAgo(q.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {hasPermission(me.permissions, "shipments") && (
          <div className="a-card plain span-3">
            <div className="card-head">
              <h2>Recently updated shipments</h2>
              <Link className="a-btn sm" href="/admin/shipments">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {recentShipments.length === 0 ? (
              <div className="a-empty">
                <Truck size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
                <strong>No shipments yet</strong>
              </div>
            ) : (
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Tracking</th>
                    <th>Shipper</th>
                    <th className="hide-sm">Lane</th>
                    <th>Status</th>
                    <th className="hide-sm">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {recentShipments.map((s) => (
                    <tr key={s.id}>
                      <td className="ref">
                        <Link href={`/admin/shipments/${s.id}`}>{formatTrackingNumber(s.trackingNumber)}</Link>
                      </td>
                      <td>{s.shipperName}</td>
                      <td className="hide-sm muted">
                        {s.origin} → {s.destination}
                      </td>
                      <td>
                        <ShipmentStatusBadge status={s.status} />
                      </td>
                      <td className="hide-sm muted">{timeAgo(s.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <div className="a-card">
          <div className="kicker">
            <MessageSquare size={14} /> Messages
          </div>
          <h3>{messages} unanswered</h3>
          <p>From the contact form.</p>
        </div>
        <div className="a-card">
          <div className="kicker">
            <Receipt size={14} /> Payments to match
          </div>
          <h3>{pendingMatch}</h3>
          <p>Customers who reported a bank transfer.</p>
        </div>
        <div className="a-card">
          <div className="kicker">
            <Truck size={14} /> In transit
          </div>
          <h3>{inTransit}</h3>
          <p>Between cargo received and delivery.</p>
        </div>
      </div>
    </>
  );
}
