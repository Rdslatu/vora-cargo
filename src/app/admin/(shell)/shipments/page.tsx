import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Plus, Truck } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { formatDate, formatDateRange, formatNumber, timeAgo } from "@/lib/format";
import { SHIPMENT_STATUSES, formatTrackingNumber, isShipmentStatus } from "@/lib/tracking";
import { ServiceBadge } from "@/components/admin/StatusBadge";
import { ShipmentStatusBadge } from "@/components/admin/ShipmentStatusBadge";

export const metadata: Metadata = { title: "Shipments" };

const PAGE_SIZE = 20;
type Search = { q?: string; status?: string; docs?: string; page?: string; deleted?: string };

function href(params: Search, patch: Partial<Search>) {
  const next = { ...params, ...patch };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v && k !== "deleted") sp.set(k, v);
  const s = sp.toString();
  return `/admin/shipments${s ? `?${s}` : ""}`;
}

export default async function ShipmentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requirePermission("shipments");
  const canManage = hasPermission(me.permissions, "shipments.manage");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = isShipmentStatus(params.status) ? params.status : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const where: Prisma.ShipmentWhereInput = {
    ...(status ? { status } : {}),
    ...(params.docs === "pending" ? { documents: { some: { status: "UPLOADED" } } } : {}),
    ...(q
      ? {
          OR: [
            { trackingNumber: { contains: q.replace(/[\s-]/g, "").toUpperCase() } },
            { shipperName: { contains: q } },
            { receiverName: { contains: q } },
            { reference: { contains: q } },
            { containerNumber: { contains: q } },
            { billOfLading: { contains: q } },
            { origin: { contains: q } },
            { destination: { contains: q } },
            { contactEmail: { contains: q } },
          ],
        }
      : {}),
  };

  const [rows, count, counts] = await Promise.all([
    prisma.shipment.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { documents: { where: { status: "UPLOADED" }, select: { id: true } } },
    }),
    prisma.shipment.count({ where }),
    prisma.shipment.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const countFor = (s?: string) => (s ? (counts.find((c) => c.status === s)?._count._all ?? 0) : counts.reduce((a, c) => a + c._count._all, 0));

  return (
    <>
      <div className="a-page-head">
        <h1>Shipments</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="meta">
            {formatNumber(count)} shipment{count === 1 ? "" : "s"}
          </span>
          {canManage && (
            <Link className="a-btn primary" href="/admin/shipments/new">
              <Plus size={14} /> New shipment
            </Link>
          )}
        </div>
      </div>
      {params.deleted && <div className="a-flash">Shipment deleted.</div>}
      {params.docs === "pending" && (
        <div className="a-flash">
          Showing shipments with uploaded documents waiting for review.{" "}
          <Link href="/admin/shipments" style={{ textDecoration: "underline" }}>
            Clear
          </Link>
        </div>
      )}

      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs" aria-label="Filter by status">
            <Link href={href(params, { status: undefined, page: undefined })} className={!status ? "active" : ""}>
              All ({countFor()})
            </Link>
            {SHIPMENT_STATUSES.map((s) => (
              <Link key={s.value} href={href(params, { status: s.value, page: undefined })} className={status === s.value ? "active" : ""}>
                {s.short} ({countFor(s.value)})
              </Link>
            ))}
          </nav>
          <form method="get" action="/admin/shipments">
            {status && <input type="hidden" name="status" value={status} />}
            <input name="q" className="a-input" placeholder="Tracking no., shipper, container, B/L…" defaultValue={q} aria-label="Search" />
            <button className="a-btn" type="submit">
              Search
            </button>
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="a-empty">
            <Truck size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No shipments</strong>Create one from a quote, or with “New shipment”.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Updated</th>
                <th>Status</th>
                <th>Shipper</th>
                <th className="hide-sm">Lane</th>
                <th>Tracking number</th>
                <th className="hide-sm">ETA</th>
                <th className="hide-sm">Docs</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="muted" title={s.updatedAt.toISOString()}>
                    {formatDate(s.updatedAt)}
                    <div style={{ fontSize: 11 }}>{timeAgo(s.updatedAt)}</div>
                  </td>
                  <td>
                    <ShipmentStatusBadge status={s.status} />
                  </td>
                  <td>
                    <Link href={`/admin/shipments/${s.id}`} style={{ fontWeight: 650 }}>
                      {s.shipperName}
                    </Link>
                    <div className="muted">
                      <ServiceBadge service={s.mode} />
                    </div>
                  </td>
                  <td className="hide-sm">
                    {s.origin}
                    <div className="muted">→ {s.destination}</div>
                  </td>
                  <td>
                    <a href={`/track/${s.trackingNumber}`} target="_blank" rel="noreferrer" style={{ color: "#00527c", textDecoration: "underline", display: "inline-flex", gap: 4, alignItems: "center" }}>
                      {formatTrackingNumber(s.trackingNumber)} <ExternalLink size={12} />
                    </a>
                  </td>
                  <td className="hide-sm muted">{formatDateRange(s.estimatedDelivery, s.estimatedDeliveryEnd)}</td>
                  <td className="hide-sm">{s.documents.length > 0 ? <span className="a-badge QUOTED">{s.documents.length} to review</span> : <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="a-pager">
          <span>
            Page {page} of {pages}
          </span>
          <div>
            {page > 1 && (
              <Link className="a-btn sm" href={href(params, { page: String(page - 1) })}>
                Previous
              </Link>
            )}
            {page < pages && (
              <Link className="a-btn sm" href={href(params, { page: String(page + 1) })}>
                Next
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
