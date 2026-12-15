import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requirePermission("customers");
  const { q = "", filter } = await searchParams;
  const customers = await prisma.customer.findMany({
    where: {
      ...(filter === "unverified" ? { verified: false } : {}),
      ...(q ? { OR: [{ name: { contains: q } }, { company: { contains: q } }, { email: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { shipments: true, quotes: true } } },
    take: 200,
  });
  const unverified = await prisma.customer.count({ where: { verified: false, active: true } });

  return (
    <>
      <div className="a-page-head">
        <h1>Customers</h1>
        <span className="meta">
          {customers.length} account{customers.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs">
            <Link href="/admin/customers" className={!filter ? "active" : ""}>
              All
            </Link>
            <Link href="/admin/customers?filter=unverified" className={filter === "unverified" ? "active" : ""}>
              Awaiting verification ({unverified})
            </Link>
          </nav>
          <form method="get" action="/admin/customers">
            <input name="q" className="a-input" placeholder="Search…" defaultValue={q} />
            <button className="a-btn" type="submit">
              Search
            </button>
          </form>
        </div>
        {customers.length === 0 ? (
          <div className="a-empty">
            <Users size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No customer accounts yet</strong>Customers register at /register.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Contact</th>
                <th>Status</th>
                <th className="num">Shipments</th>
                <th className="num">Quotes</th>
                <th className="hide-sm">Registered</th>
                <th className="hide-sm">Last login</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="ref">
                    <Link href={`/admin/customers/${c.id}`}>{c.company ?? "—"}</Link>
                  </td>
                  <td>
                    {c.name}
                    <div className="muted">{c.email}</div>
                  </td>
                  <td>
                    {!c.active ? <span className="a-badge CLOSED">Closed</span> : c.verified ? <span className="a-badge BOOKED">Verified</span> : <span className="a-badge REVIEWING">Unverified</span>}
                  </td>
                  <td className="num">{c._count.shipments}</td>
                  <td className="num">{c._count.quotes}</td>
                  <td className="hide-sm muted">{formatDate(c.createdAt)}</td>
                  <td className="hide-sm muted">{c.lastLoginAt ? timeAgo(c.lastLoginAt) : "Never"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
