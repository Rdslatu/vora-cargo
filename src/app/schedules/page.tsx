import type { Metadata } from "next";
import { Clock, Hourglass, Warehouse } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/PublicShell";
import { RoutesTable } from "@/components/RoutesTable";
import { CtaPair } from "@/components/CtaPair";

export const metadata: Metadata = {
  title: "Schedules",
  description: "Sailings, flights and truck runs from Dili — departure days, cut-offs and transit times for every Vora Cargo route.",
};

export const dynamic = "force-dynamic";

export default async function SchedulesPage({ searchParams }: { searchParams: Promise<{ mode?: string; from?: string; to?: string }> }) {
  const { mode, from, to } = await searchParams;
  const routes = await prisma.route.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }).catch(() => []);
  const group = ["Sea", "Air", "Road"].includes(mode ?? "") ? (mode as string) : "All";

  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>Schedules</h1>
        <p>Find a sailing, flight or truck run from Dili, then book it in a few clicks.</p>
      </section>

      <section className="section tight">
        <div className="rail">
          <RoutesTable routes={routes} showSearch initialGroup={group} initialFrom={from ?? ""} initialTo={to ?? ""} />
          <p className="table-note">Departure days and cut-offs are updated by our operations team. Public holidays may change a departure — we&rsquo;ll tell you when you book.</p>
        </div>
      </section>

      <section className="section grey">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Before you book</h2>
              <p>Three times to know so your cargo makes the departure you want.</p>
            </div>
          </div>
          <div className="grid-3">
            <div className="card white">
              <Clock size={30} className="icon" />
              <h3>Cut-off</h3>
              <p>The latest time your cargo and documents must reach us to make the departure.</p>
            </div>
            <div className="card white">
              <Hourglass size={30} className="icon" />
              <h3>Transit time</h3>
              <p>How long the main move takes, from departure to arrival at the destination port or airport.</p>
            </div>
            <div className="card white">
              <Warehouse size={30} className="icon" />
              <h3>Free time</h3>
              <p>The days you can leave a container at the port before storage charges start.</p>
            </div>
          </div>
        </div>
      </section>

      <CtaPair />
    </PublicShell>
  );
}
