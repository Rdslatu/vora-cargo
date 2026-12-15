import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateRange } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { modeGroup } from "@/lib/validation";
import { PortalShell } from "@/components/PortalShell";
import { ShipmentPill } from "@/components/StatusPill";
import { ModeIcon } from "@/components/ServiceIcon";

export const metadata: Metadata = { title: "My shipments", robots: { index: false } };
export const dynamic = "force-dynamic";

const FILTERS = [
  ["all", "All"],
  ["progress", "In progress"],
  ["action", "Action needed"],
  ["delivered", "Delivered"],
] as const;

export default async function MyShipments({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const me = await requireCustomer("/account/shipments");
  const { filter = "all" } = await searchParams;

  const all = await prisma.shipment.findMany({
    where: { customerId: me.id },
    orderBy: { updatedAt: "desc" },
    include: { documents: { where: { status: { in: ["REQUESTED", "REJECTED"] } }, select: { id: true } } },
  });
  const rows = all.filter((s) => {
    const needs = s.documents.length > 0;
    if (filter === "progress") return !["DELIVERED", "CANCELLED"].includes(s.status);
    if (filter === "action") return needs || s.status === "ON_HOLD";
    if (filter === "delivered") return s.status === "DELIVERED";
    return true;
  });

  return (
    <PortalShell customer={me} title="Your shipments" subtitle={`${all.length} shipment${all.length === 1 ? "" : "s"} on your account`}>
      <div className="chips" style={{ marginBottom: 20 }}>
        {FILTERS.map(([k, l]) => (
          <Link key={k} className={`chip ${filter === k ? "active" : ""}`} href={`/account/shipments?filter=${k}`} style={{ display: "inline-flex", alignItems: "center" }}>
            {l}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="empty">
          <strong>No shipments here</strong>
          {all.length === 0 ? "Accept a quote to create your first booking." : "Try another filter."}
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
                <th>Your ref</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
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
                    <td>{s.reference ?? "—"}</td>
                    <td style={{ textAlign: "right" }}>
                      <Link className="btn outline" href={`/account/shipments/${s.id}${needs ? "#documents" : ""}`}>
                        {needs ? "Upload" : "Open"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </PortalShell>
  );
}
