import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDate, formatNumber, timeAgo } from "@/lib/format";
import { STATUS_OPTIONS, SERVICE_OPTIONS } from "@/lib/validation";
import { ServiceBadge, StatusBadge } from "@/components/admin/StatusBadge";

export const metadata: Metadata = { title: "Quotes" };

const PAGE_SIZE = 20;
const statusValues = STATUS_OPTIONS.map((s) => s.value) as string[];
const serviceValues = SERVICE_OPTIONS.map((s) => s.value) as string[];

type Search = { q?: string; status?: string; service?: string; page?: string; deleted?: string };

function buildHref(params: Search, patch: Partial<Search>) {
  const next = { ...params, ...patch };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v && k !== "deleted") sp.set(k, v);
  const s = sp.toString();
  return `/admin/quotes${s ? `?${s}` : ""}`;
}

export default async function QuotesPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requirePermission("quotes");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = statusValues.includes(params.status ?? "") ? params.status : undefined;
  const service = serviceValues.includes(params.service ?? "") ? params.service : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const where: Prisma.QuoteRequestWhereInput = {
    ...(status ? { status: status as Prisma.QuoteRequestWhereInput["status"] } : {}),
    ...(service ? { service: service as Prisma.QuoteRequestWhereInput["service"] } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q } },
            { company: { contains: q } },
            { contactName: { contains: q } },
            { email: { contains: q } },
            { origin: { contains: q } },
            { destination: { contains: q } },
            { commodity: { contains: q } },
          ],
        }
      : {}),
  };

  const [rows, count, counts] = await Promise.all([
    prisma.quoteRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.quoteRequest.count({ where }),
    prisma.quoteRequest.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const countFor = (s?: string) =>
    s ? (counts.find((c) => c.status === s)?._count._all ?? 0) : counts.reduce((a, c) => a + c._count._all, 0);

  return (
    <>
      <div className="a-page-head">
        <h1>Quotes</h1>
        <span className="meta">{formatNumber(count)} request{count === 1 ? "" : "s"}</span>
      </div>

      {params.deleted && <div className="a-flash">Quote request deleted.</div>}

      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs" aria-label="Filter by status">
            <Link href={buildHref(params, { status: undefined, page: undefined })} className={!status ? "active" : ""}>
              All ({countFor()})
            </Link>
            {STATUS_OPTIONS.map((s) => (
              <Link
                key={s.value}
                href={buildHref(params, { status: s.value, page: undefined })}
                className={status === s.value ? "active" : ""}
              >
                {s.label} ({countFor(s.value)})
              </Link>
            ))}
          </nav>
          <form method="get" action="/admin/quotes">
            {status && <input type="hidden" name="status" value={status} />}
            <select name="service" className="a-select" defaultValue={service ?? ""} aria-label="Service">
              <option value="">All services</option>
              {SERVICE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <input name="q" className="a-input" placeholder="Search…" defaultValue={q} aria-label="Search" />
            <button className="a-btn" type="submit">
              Filter
            </button>
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="a-empty">
            <Inbox size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No quote requests match</strong>
            Try a different status or clear the search.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Company</th>
                <th className="hide-sm">Lane</th>
                <th className="hide-sm">Service</th>
                <th className="hide-sm num">Weight</th>
                <th className="hide-sm">Pickup</th>
                <th>Status</th>
                <th className="hide-sm">Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="ref">
                    <Link href={`/admin/quotes/${r.id}`}>{r.reference}</Link>
                  </td>
                  <td>
                    {r.company}
                    <div className="muted">{r.contactName}</div>
                  </td>
                  <td className="hide-sm">
                    {r.origin}
                    <div className="muted">→ {r.destination}</div>
                  </td>
                  <td className="hide-sm">
                    <ServiceBadge service={r.service} />
                  </td>
                  <td className="hide-sm num">{r.weightLbs ? `${formatNumber(r.weightLbs)} lb` : "—"}</td>
                  <td className="hide-sm muted">{formatDate(r.pickupDate, { timeZone: "UTC" })}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="hide-sm muted" title={r.createdAt.toISOString()}>
                    {timeAgo(r.createdAt)}
                  </td>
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
              <Link className="a-btn sm" href={buildHref(params, { page: String(page - 1) })}>
                Previous
              </Link>
            )}
            {page < pages && (
              <Link className="a-btn sm" href={buildHref(params, { page: String(page + 1) })}>
                Next
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
