import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { modeShort } from "@/lib/validation";
import { PortalShell } from "@/components/PortalShell";
import { QuotePill } from "@/components/StatusPill";

export const metadata: Metadata = { title: "My quotes", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MyQuotes() {
  const me = await requireCustomer("/account/quotes");
  const quotes = await prisma.quoteRequest.findMany({
    where: { customerId: me.id },
    orderBy: { createdAt: "desc" },
    include: { shipments: { select: { id: true }, take: 1 } },
  });

  return (
    <PortalShell
      customer={me}
      title="Your quotes"
      subtitle={me.verified ? "Prices appear here as soon as our team confirms them." : "Your account is being verified — prices are confirmed by our team within one working day."}
      actions={
        <Link className="btn primary" href="/quote">
          Request a new quote
        </Link>
      }
    >
      {quotes.length === 0 ? (
        <div className="empty">
          <strong>No quotes yet</strong>
          <Link href="/quote" className="link-ul">
            Price your first shipment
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
                <th>Cargo</th>
                <th>Status</th>
                <th>Price</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id}>
                  <td>
                    <strong>{q.reference}</strong>
                    <div className="muted" style={{ fontSize: 14 }}>
                      {formatDate(q.createdAt)}
                    </div>
                  </td>
                  <td>
                    {q.origin.split(",")[0]} to {q.destination.split(",")[0]}
                  </td>
                  <td>{modeShort(q.mode)}</td>
                  <td>{q.commodity}</td>
                  <td>
                    <QuotePill status={q.status} />
                  </td>
                  <td>
                    <strong>{q.priceTotal ? formatMoney(q.priceTotal, q.currency) : "—"}</strong>
                    {q.validUntil && q.status === "QUOTED" && (
                      <div className="muted" style={{ fontSize: 14 }}>
                        Valid until {formatDate(q.validUntil, { timeZone: "UTC" })}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {q.status === "QUOTED" ? (
                      <Link className="btn primary" href={`/book/${q.id}`}>
                        Review &amp; book
                      </Link>
                    ) : q.shipments[0] ? (
                      <Link className="btn outline" href={`/account/shipments/${q.shipments[0].id}`}>
                        Shipment
                      </Link>
                    ) : (
                      <Link className="btn outline" href={`/book/${q.id}`}>
                        Details
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalShell>
  );
}
