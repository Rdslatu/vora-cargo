import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidTrackingNumber, normalizeTrackingNumber, shipmentStatus, trackingUrl } from "@/lib/tracking";
import { serviceLabel } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/track/VC4821093755 — public JSON tracking endpoint
 * (useful for customer portals or an "Orders" table like the one in your screenshot).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ number: string }> }) {
  const { number } = await ctx.params;
  const n = normalizeTrackingNumber(number);
  if (!isValidTrackingNumber(n)) {
    return NextResponse.json({ error: "Invalid tracking number format." }, { status: 400 });
  }

  const s = await prisma.shipment.findUnique({
    where: { trackingNumber: n },
    include: { events: { orderBy: { occurredAt: "desc" } }, legs: { orderBy: { sequence: "asc" } } },
  });
  if (!s) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });

  return NextResponse.json({
    trackingNumber: s.trackingNumber,
    trackingUrl: trackingUrl(s.trackingNumber),
    status: { code: s.status, label: shipmentStatus(s.status).label },
    service: { code: s.service, label: serviceLabel(s.service) },
    origin: s.origin,
    destination: s.destination,
    shipper: s.shipperName,
    receiver: s.receiverName,
    pieces: s.pieces,
    weightLbs: s.weightLbs,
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
    events: s.events.map((e) => ({
      time: e.occurredAt,
      status: { code: e.status, label: shipmentStatus(e.status).label },
      description: e.description,
      location: e.location,
    })),
  });
}
