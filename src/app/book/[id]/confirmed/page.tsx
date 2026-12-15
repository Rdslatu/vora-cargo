import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatTrackingNumber } from "@/lib/tracking";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = { title: "Booking confirmed", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ConfirmedPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ shipment?: string }> }) {
  const me = await requireCustomer();
  const { id } = await params;
  const { shipment } = await searchParams;
  const s = await prisma.shipment.findFirst({ where: { id: Number(shipment), customerId: me.id, quoteId: Number(id) } });
  if (!s) notFound();

  return (
    <PublicShell>
      <section className="section">
        <div className="rail" style={{ maxWidth: 760 }}>
          <div className="wizard-panel" style={{ textAlign: "center" }}>
            <span style={{ display: "inline-grid", placeItems: "center", width: 72, height: 72, borderRadius: "50%", background: "#3a84ef", color: "#fff", marginBottom: 18 }}>
              <Check size={34} />
            </span>
            <h2>Booking confirmed</h2>
            <p className="lead" style={{ margin: "0 auto 12px" }}>
              Your tracking number is
            </p>
            <p style={{ fontSize: 36, fontWeight: 700, letterSpacing: "0.04em", marginBottom: 20 }}>{formatTrackingNumber(s.trackingNumber)}</p>
            <p className="muted" style={{ marginBottom: 28 }}>
              Next, upload your commercial invoice and packing list so we can lodge the customs declaration before departure. Your invoice will appear in My Vora Cargo once the shipment is cleared.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link className="btn primary lg" href={`/account/shipments/${s.id}#documents`}>
                Upload documents
              </Link>
              <Link className="btn outline lg" href={`/track/${s.trackingNumber}`}>
                Track shipment
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
