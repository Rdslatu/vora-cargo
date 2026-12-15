import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { toDateInput } from "@/lib/format";
import { ShipmentForm, type ShipmentFormValues } from "@/components/admin/ShipmentForm";

export const metadata: Metadata = { title: "New shipment" };

export default async function NewShipmentPage({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  await requirePermission("shipments.manage");
  const { quote } = await searchParams;

  const customers = await prisma.customer.findMany({ where: { active: true }, orderBy: { company: "asc" }, select: { id: true, name: true, company: true, email: true } });

  let values: ShipmentFormValues = { shipDate: toDateInput(new Date()) };
  let quoteRef: string | null = null;
  const quoteId = Number(quote);
  if (Number.isInteger(quoteId) && quoteId > 0) {
    const q = await prisma.quoteRequest.findUnique({ where: { id: quoteId } });
    if (q) {
      quoteRef = q.reference;
      values = {
        quoteId: q.id,
        customerId: q.customerId,
        mode: q.mode,
        shipperName: q.company,
        contactName: q.contactName,
        contactEmail: q.email,
        contactPhone: q.phone,
        origin: q.origin,
        destination: q.destination,
        description: q.commodity,
        pieces: q.pieces,
        weightKg: q.weightKg,
        volumeCbm: q.volumeCbm?.toString() ?? null,
        containerSize: q.containerSize,
        shipDate: toDateInput(q.readyDate ?? new Date()),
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
              <ShipmentForm values={values} customers={customers} />
            </div>
          </section>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>What happens next</h2>
            </div>
            <div className="card-body" style={{ color: "#616161", display: "grid", gap: 8 }}>
              <p>A tracking number (VC + 10 digits) and public tracking link are generated when you save.</p>
              <p>The first milestone “Booking confirmed” is added, and the commercial invoice and packing list are requested from the customer automatically.</p>
              <p>If the contact email matches a My Vora Cargo account, the shipment appears in their portal.</p>
              {quoteRef && <p>Quote {quoteRef} will be marked as Booked.</p>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
