import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  await requirePermission("customers");
  const groups = await prisma.quoteRequest.groupBy({
    by: ["email"],
    _count: { _all: true },
    _max: { createdAt: true },
    orderBy: { _max: { createdAt: "desc" } },
    take: 100,
  });

  const latest = groups.length
    ? await prisma.quoteRequest.findMany({
        where: { email: { in: groups.map((g) => g.email) } },
        orderBy: { createdAt: "desc" },
        select: { email: true, company: true, contactName: true, phone: true },
        distinct: ["email"],
      })
    : [];
  const byEmail = new Map(latest.map((l) => [l.email, l]));

  return (
    <>
      <div className="a-page-head">
        <h1>Customers</h1>
        <span className="meta">{groups.length} contact{groups.length === 1 ? "" : "s"}</span>
      </div>
      <div className="a-table-wrap">
        {groups.length === 0 ? (
          <div className="a-empty">
            <Users size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No customers yet</strong>
            Contacts are created automatically from quote requests.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Contact</th>
                <th className="hide-sm">Phone</th>
                <th className="num">Requests</th>
                <th className="hide-sm">Last request</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const c = byEmail.get(g.email);
                return (
                  <tr key={g.email}>
                    <td className="ref">
                      <Link href={`/admin/quotes?q=${encodeURIComponent(g.email)}`}>{c?.company ?? "—"}</Link>
                    </td>
                    <td>
                      {c?.contactName}
                      <div className="muted">{g.email}</div>
                    </td>
                    <td className="hide-sm muted">{c?.phone}</td>
                    <td className="num">{g._count._all}</td>
                    <td className="hide-sm muted">{g._max.createdAt ? timeAgo(g._max.createdAt) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
