import type { Metadata } from "next";
import Link from "next/link";
import { Check, Receipt } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDate, formatMoney } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { InvoiceBadge } from "@/components/admin/ShipmentStatusBadge";
import { setInvoiceStatusAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Invoices" };

const STATUSES = ["ISSUED", "PAYMENT_PENDING", "PAID", "CANCELLED"] as const;

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("billing");
  const { status } = await searchParams;
  const where: Prisma.InvoiceWhereInput = STATUSES.includes(status as never) ? { status: status as (typeof STATUSES)[number] } : {};
  const [invoices, counts] = await Promise.all([
    prisma.invoice.findMany({ where, orderBy: { issuedAt: "desc" }, take: 200, include: { shipment: { select: { id: true, trackingNumber: true, shipperName: true } } } }),
    prisma.invoice.groupBy({ by: ["status"], _count: { _all: true }, _sum: { total: true } }),
  ]);
  const sumFor = (s: string) => Number(counts.find((c) => c.status === s)?._sum.total ?? 0);
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;

  return (
    <>
      <div className="a-page-head">
        <h1>Invoices</h1>
        <span className="meta">
          {formatMoney(sumFor("ISSUED") + sumFor("PAYMENT_PENDING"))} outstanding · {formatMoney(sumFor("PAID"))} paid
        </span>
      </div>
      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs">
            <Link href="/admin/invoices" className={!status ? "active" : ""}>
              All
            </Link>
            {STATUSES.map((s) => (
              <Link key={s} href={`/admin/invoices?status=${s}`} className={status === s ? "active" : ""}>
                {s === "PAYMENT_PENDING" ? "Payment pending" : s[0] + s.slice(1).toLowerCase()} ({countFor(s)})
              </Link>
            ))}
          </nav>
        </div>
        {invoices.length === 0 ? (
          <div className="a-empty">
            <Receipt size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No invoices</strong>Issue invoices from a shipment page.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Shipment</th>
                <th>Customer</th>
                <th>Status</th>
                <th className="hide-sm">Issued</th>
                <th className="hide-sm">Due</th>
                <th className="num">Total</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="ref">
                    <Link href={`/admin/shipments/${inv.shipment.id}#invoices`}>{inv.number}</Link>
                    {inv.paymentRef && <div className="muted">Customer ref: {inv.paymentRef}</div>}
                  </td>
                  <td className="muted">{formatTrackingNumber(inv.shipment.trackingNumber)}</td>
                  <td>{inv.shipment.shipperName}</td>
                  <td>
                    <InvoiceBadge status={inv.status} />
                  </td>
                  <td className="hide-sm muted">{formatDate(inv.issuedAt)}</td>
                  <td className="hide-sm muted">{inv.dueDate ? formatDate(inv.dueDate, { timeZone: "UTC" }) : "—"}</td>
                  <td className="num">
                    <strong>{formatMoney(inv.total, inv.currency)}</strong>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {(inv.status === "ISSUED" || inv.status === "PAYMENT_PENDING") && (
                      <form action={setInvoiceStatusAction.bind(null, inv.id, "PAID", `/admin/invoices${status ? `?status=${status}` : ""}`)} style={{ display: "inline" }}>
                        <button className="a-btn sm" type="submit">
                          <Check size={13} /> Mark paid
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
