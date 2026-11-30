import Link from "next/link";
import { ArrowRight, ArrowUp, Inbox, Package, Snowflake, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatNumber, greeting, timeAgo } from "@/lib/format";
import { SERVICE_OPTIONS } from "@/lib/validation";
import { StatusBadge } from "@/components/admin/StatusBadge";

function Spark({ points }: { points: number[] }) {
  const max = Math.max(1, ...points);
  const pts = points
    .map((p, i) => `${(i / Math.max(1, points.length - 1)) * 36},${14 - (p / max) * 12 - 1}`)
    .join(" ");
  return (
    <svg className="a-spark" viewBox="0 0 36 14" aria-hidden="true">
      <polyline points={pts} />
    </svg>
  );
}

export default async function AdminHome() {
  await requirePermission("dashboard");
  const since = new Date(Date.now() - 30 * 86400_000);

  const [total30, new30, quoted30, booked30, byService, recent, totalAll, daily, inTransit] = await Promise.all([
    prisma.quoteRequest.count({ where: { createdAt: { gte: since } } }),
    prisma.quoteRequest.count({ where: { status: "NEW" } }),
    prisma.quoteRequest.count({ where: { status: "QUOTED" } }),
    prisma.quoteRequest.count({ where: { status: "BOOKED", updatedAt: { gte: since } } }),
    prisma.quoteRequest.groupBy({ by: ["service"], _count: { _all: true } }),
    prisma.quoteRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, reference: true, company: true, origin: true, destination: true, status: true, createdAt: true },
    }),
    prisma.quoteRequest.count(),
    prisma.quoteRequest.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } },
      select: { createdAt: true },
    }),
    prisma.shipment.count({ where: { status: { in: ["PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"] } } }).catch(() => 0),
  ]);

  // 7-day sparkline buckets
  const buckets = Array.from({ length: 7 }, () => 0);
  for (const d of daily) {
    const idx = 6 - Math.min(6, Math.floor((Date.now() - d.createdAt.getTime()) / 86400_000));
    buckets[idx]++;
  }

  const conversion = total30 ? Math.round((booked30 / total30) * 100) : 0;
  const serviceCounts = SERVICE_OPTIONS.map((s) => ({
    ...s,
    count: byService.find((b) => b.service === s.value)?._count._all ?? 0,
  }));
  const maxService = Math.max(1, ...serviceCounts.map((s) => s.count));

  return (
    <>
      <div className="a-stats-row">
        <div className="scope">
          All channels
          <strong>Last 30 days</strong>
        </div>
        <div className="a-stats">
          <div className="a-stat">
            <span>Requests</span>
            <strong>
              {formatNumber(total30)} <Spark points={buckets} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Awaiting review</span>
            <strong>
              {formatNumber(new30)} <Spark points={[1, 2, 1, 3, 2, 3, 2]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Quoted</span>
            <strong>
              {formatNumber(quoted30)} <Spark points={[1, 1, 2, 2, 3, 2, 3]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Booked</span>
            <strong>
              {formatNumber(booked30)} <Spark points={[0, 1, 1, 2, 2, 3, 3]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>In transit</span>
            <strong>
              <Link href="/admin/shipments">{formatNumber(inTransit)}</Link> <Spark points={[1, 2, 2, 3, 2, 3, 3]} />
            </strong>
          </div>
          <div className="a-stat">
            <span>Conversion rate</span>
            <strong>
              {conversion}% <Spark points={[1, 1, 1, 1, 1, 1, 1]} />
            </strong>
          </div>
        </div>
      </div>

      <div className="a-greeting">
        <p>{greeting()}</p>
        <h1>Let&rsquo;s keep the freight moving.</h1>
      </div>

      <div className="a-ask">
        <form action="/admin/quotes" method="get">
          <Truck size={18} className="lead" />
          <input name="q" placeholder="Search by company, lane, commodity or reference…" aria-label="Search quotes" />
          <button type="submit" aria-label="Search">
            <ArrowUp size={16} />
          </button>
        </form>
      </div>
      <div className="a-chips">
        <Link className="a-chip" href="/admin/quotes?status=NEW">
          Review new requests <span className="count">{new30}</span>
        </Link>
        <Link className="a-chip" href="/admin/quotes?status=QUOTED">
          Follow up on quotes <span className="count">{quoted30}</span>
        </Link>
      </div>

      <div className="a-cards">
        <div className="a-card has-art">
          <div className="kicker">
            <span className="a-ring" /> {totalAll === 0 ? "0 of 1 tasks completed" : "1 of 2 tasks completed"}
          </div>
          <h2>Work the inbox</h2>
          <p>
            {new30 > 0
              ? `${new30} new request${new30 === 1 ? "" : "s"} waiting for a dispatcher.`
              : "Inbox is clear. New requests from the quote form land here."}
          </p>
          <Link className="a-btn" href="/admin/quotes?status=NEW">
            Open inbox
          </Link>
          <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
            <rect x="20" y="40" width="70" height="50" rx="6" fill="#e1edff" />
            <rect x="20" y="40" width="70" height="14" rx="6" fill="#3a84ef" />
            <rect x="32" y="64" width="46" height="6" rx="3" fill="#fff" />
            <rect x="32" y="76" width="30" height="6" rx="3" fill="#fff" />
            <circle cx="96" cy="84" r="12" fill="#cdfee1" />
            <path d="M90 84l4 4 8-8" stroke="#0c5132" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>

        <div className="a-card has-art">
          <div className="kicker">Service mix</div>
          <h2>What customers are asking for</h2>
          <div className="a-bars">
            {serviceCounts.map((s) => (
              <div className="a-bar" key={s.value}>
                <span>{s.label}</span>
                <div className="track">
                  <div className="fill" style={{ width: `${(s.count / maxService) * 100}%` }} />
                </div>
                <span className="val">{s.count}</span>
              </div>
            ))}
          </div>
          <svg className="art" viewBox="0 0 120 120" aria-hidden="true" style={{ opacity: 0.35 }}>
            <rect x="24" y="52" width="60" height="34" rx="4" fill="#303030" />
            <rect x="84" y="62" width="20" height="24" rx="3" fill="#303030" />
            <circle cx="40" cy="92" r="7" fill="#1a1a1a" />
            <circle cx="92" cy="92" r="7" fill="#1a1a1a" />
          </svg>
        </div>

        <div className="a-card has-art">
          <div className="kicker">Quote form</div>
          <h2>Your public quote page is live</h2>
          <p>Customers can request FTL, LTL and reefer capacity from the online form.</p>
          <Link className="a-btn" href="/quote" target="_blank">
            View quote page
          </Link>
          <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
            <rect x="30" y="30" width="64" height="76" rx="8" fill="#e3e3e3" />
            <rect x="40" y="42" width="44" height="8" rx="4" fill="#fff" />
            <rect x="40" y="56" width="44" height="8" rx="4" fill="#fff" />
            <rect x="40" y="70" width="28" height="8" rx="4" fill="#fff" />
            <rect x="40" y="88" width="30" height="10" rx="5" fill="#3a84ef" />
          </svg>
        </div>

        <div className="a-card plain span-3">
          <div className="card-head">
            <h2>Recent requests</h2>
            <Link className="a-btn sm" href="/admin/quotes">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="a-empty">
              <Inbox size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
              <strong>No quote requests yet</strong>
              Submissions from the public quote form will appear here.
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
                {recent.map((q) => (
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

        <div className="a-card">
          <div className="kicker">
            <Truck size={14} /> Full truckload
          </div>
          <h3>{serviceCounts[0].count} request{serviceCounts[0].count === 1 ? "" : "s"}</h3>
          <p>Dedicated dry van and flatbed inquiries.</p>
        </div>
        <div className="a-card">
          <div className="kicker">
            <Package size={14} /> LTL
          </div>
          <h3>{serviceCounts[1].count} request{serviceCounts[1].count === 1 ? "" : "s"}</h3>
          <p>Palletized freight sharing trailer space.</p>
        </div>
        <div className="a-card">
          <div className="kicker">
            <Snowflake size={14} /> Refrigerated
          </div>
          <h3>{serviceCounts[2].count} request{serviceCounts[2].count === 1 ? "" : "s"}</h3>
          <p>Temperature-controlled loads.</p>
        </div>
      </div>
    </>
  );
}
