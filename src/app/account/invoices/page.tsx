import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { PortalShell } from "@/components/PortalShell";
import { InvoicePill } from "@/components/StatusPill";

export const metadata: Metadata = { title: "Invoices", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MyInvoices() {
  const me = await requireCustomer("/account/invoices");
  const invoices = await prisma.invoice.findMany({
    where: { shipment: { customerId: me.id }, status: { not: "DRAFT" } },
    orderBy: { issuedAt: "desc" },
    include: { shipment: { select: { id: true, trackingNumber: true, origin: true, destination: true } } },
  });
  const due = invoices.filter((i) => i.status === "ISSUED").reduce((a, i) => a + Number(i.total), 0);

  return (
    <PortalShell customer={me} title="Invoices and payments" subtitle={due > 0 ? `${formatMoney(due)} outstanding` : "Nothing outstanding"}>
      {invoices.length === 0 ? (
        <div className="empty">
          <strong>No invoices yet</strong>Invoices are issued once a shipment is cleared.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Shipment</th>
                <th>Issued</th>
                <th>Due</th>
                <th>Status</th>
                <th>Amount</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <strong>{inv.number}</strong>
                  </td>
                  <td>
                    <Link href={`/account/shipments/${inv.shipment.id}`} className="link-ul">
                      {formatTrackingNumber(inv.shipment.trackingNumber)}
                    </Link>
                    <div className="muted" style={{ fontSize: 14 }}>
                      {inv.shipment.origin.split(",")[0]} to {inv.shipment.destination.split(",")[0]}
                    </div>
                  </td>
                  <td>{formatDate(inv.issuedAt)}</td>
                  <td>{inv.dueDate ? formatDate(inv.dueDate, { timeZone: "UTC" }) : "On receipt"}</td>
                  <td>
                    <InvoicePill status={inv.status} />
                  </td>
                  <td>
                    <strong>{formatMoney(inv.total, inv.currency)}</strong>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Link className={`btn ${inv.status === "ISSUED" ? "primary" : "outline"}`} href={`/account/invoices/${inv.id}`}>
                      {inv.status === "ISSUED" ? "Pay" : "View"}
                    </Link>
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
