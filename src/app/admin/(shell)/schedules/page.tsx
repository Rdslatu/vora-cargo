import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { modeShort } from "@/lib/validation";
import { RouteForm } from "@/components/admin/RouteForm";
import { deleteRouteAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Schedules" };

export default async function SchedulesAdminPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requirePermission("schedules");
  const { edit } = await searchParams;
  const routes = await prisma.route.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const editing = edit ? routes.find((r) => r.id === Number(edit)) : undefined;

  return (
    <>
      <div className="a-page-head">
        <h1>Schedules</h1>
        <span className="meta">
          {routes.length} route{routes.length === 1 ? "" : "s"} · shown at /schedules and on the home page
        </span>
      </div>
      <div className="a-detail">
        <div className="col">
          <div className="a-table-wrap">
            {routes.length === 0 ? (
              <div className="a-empty">
                <CalendarDays size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
                <strong>No routes yet</strong>Add the first sailing, flight or truck run on the right.
              </div>
            ) : (
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Mode</th>
                    <th className="hide-sm">Service</th>
                    <th>Departs</th>
                    <th className="hide-sm">Cut-off</th>
                    <th>Transit</th>
                    <th>Visible</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {routes.map((r) => (
                    <tr key={r.id} style={editing?.id === r.id ? { background: "#e1edff" } : undefined}>
                      <td className="ref">
                        <Link href={`/admin/schedules?edit=${r.id}`}>
                          {r.from} ⇄ {r.to}
                        </Link>
                      </td>
                      <td>
                        <span className="a-badge service">{modeShort(r.mode)}</span>
                      </td>
                      <td className="hide-sm muted">{r.service}</td>
                      <td>{r.departs}</td>
                      <td className="hide-sm muted">{r.cutoff ?? "—"}</td>
                      <td>{r.transit}</td>
                      <td>{r.active ? <span className="a-badge BOOKED">Yes</span> : <span className="a-badge CLOSED">Hidden</span>}</td>
                      <td style={{ textAlign: "right" }}>
                        <form action={deleteRouteAction.bind(null, r.id)} style={{ display: "inline" }}>
                          <button type="submit" title="Delete route" aria-label="Delete route" style={{ background: "transparent", border: 0, color: "#8a8a8a", cursor: "pointer" }}>
                            <Trash2 size={14} />
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>{editing ? `Edit ${editing.from} ⇄ ${editing.to}` : "Add route"}</h2>
              {editing && (
                <Link className="a-btn sm" href="/admin/schedules">
                  New
                </Link>
              )}
            </div>
            <div className="card-body">
              <RouteForm key={editing?.id ?? "new"} values={editing ?? {}} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
