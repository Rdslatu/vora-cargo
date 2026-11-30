import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { ShipmentForm, type ShipmentFormValues } from "@/components/admin/ShipmentForm";

export const metadata: Metadata = { title: "New shipment" };

function ymd(d?: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export default async function NewShipmentPage({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  await requirePermission("shipments.manage");
  const { quote } = await searchParams;

  let values: ShipmentFormValues = { shipDate: ymd(new Date()) };
  let quoteRef: string | null = null;

  const quoteId = Number(quote);
  if (Number.isInteger(quoteId) && quoteId > 0) {
    const q = await prisma.quoteRequest.findUnique({ where: { id: quoteId } });
    if (q) {
      quoteRef = q.reference;
      values = {
        quoteId: q.id,
        service: q.service === "UNSURE" ? "FTL" : q.service,
        shipperName: q.company,
        contactName: q.contactName,
        contactEmail: q.email,
        contactPhone: q.phone,
        origin: q.origin,
        destination: q.destination,
        description: q.commodity,
        pieces: q.palletCount,
        weightLbs: q.weightLbs,
        reference: q.reference,
        shipDate: ymd(q.pickupDate ?? new Date()),
      };
    }
  }

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/shipments" aria-label="Back to shipments">
            <ArrowLeft size={15} />
          </Link>
          <h1>New shipment</h1>
          {quoteRef && <span className="a-badge service">from quote {quoteRef}</span>}
        </div>
      </div>

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Shipment details</h2>
            </div>
            <div className="card-body">
              <ShipmentForm values={values} />
            </div>
          </section>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>What happens next</h2>
            </div>
            <div className="card-body" style={{ color: "#616161", display: "grid", gap: 8 }}>
              <p>A unique tracking number (VC + 10 digits) and a public tracking link are generated when you save.</p>
              <p>The first event “Shipment information received” is added automatically. Add pickup, transit and delivery scans from the shipment page.</p>
              {quoteRef && <p>The quote {quoteRef} will be marked as Booked.</p>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
