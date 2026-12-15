import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidTrackingNumber, normalizeTrackingNumber, shipmentStatus, trackingUrl } from "@/lib/tracking";
import { modeLabel } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/track/VC4821093756 — public JSON tracking endpoint. */
export async function GET(_req: Request, ctx: { params: Promise<{ number: string }> }) {
  const { number } = await ctx.params;
  const n = normalizeTrackingNumber(number);
  if (!isValidTrackingNumber(n)) return NextResponse.json({ error: "Invalid tracking number format." }, { status: 400 });

  const s = await prisma.shipment.findUnique({
    where: { trackingNumber: n },
    include: { events: { orderBy: { occurredAt: "desc" } }, legs: { orderBy: { sequence: "asc" } } },
  });
  if (!s) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });

  return NextResponse.json({
    trackingNumber: s.trackingNumber,
    trackingUrl: trackingUrl(s.trackingNumber),
    status: { code: s.status, label: shipmentStatus(s.status).label },
    mode: { code: s.mode, label: modeLabel(s.mode) },
    origin: s.origin,
    destination: s.destination,
    shipper: s.shipperName,
    receiver: s.receiverName,
    pieces: s.pieces,
    weightKg: s.weightKg,
    volumeCbm: s.volumeCbm,
    containerNumber: s.containerNumber,
    containerSize: s.containerSize,
    billOfLading: s.billOfLading,
    reference: s.reference,
    shipDate: s.shipDate,
    estimatedDelivery: s.estimatedDelivery,
    estimatedDeliveryEnd: s.estimatedDeliveryEnd,
    deliveredAt: s.deliveredAt,
    signedBy: s.signedBy,
    legs: s.legs.map((l) => ({
      sequence: l.sequence,
      carrierRef: l.carrierRef,
      departurePoint: l.departurePoint,
      arrivalPoint: l.arrivalPoint,
      estimatedDeparture: l.estimatedDeparture,
      estimatedArrival: l.estimatedArrival,
      actualDeparture: l.actualDeparture,
      actualArrival: l.actualArrival,
    })),
    events: s.events.map((e) => ({ time: e.occurredAt, status: { code: e.status, label: shipmentStatus(e.status).label }, description: e.description, location: e.location })),
  });
}
