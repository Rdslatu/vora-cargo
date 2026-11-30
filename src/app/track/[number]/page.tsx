import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackSearch } from "@/components/TrackSearch";
import { TrackingResult } from "@/components/TrackingResult";
import { formatTrackingNumber, isValidTrackingNumber, normalizeTrackingNumber, shipmentStatus } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const { number } = await params;
  const n = normalizeTrackingNumber(number);
  return {
    title: `Track ${formatTrackingNumber(n)}`,
    robots: { index: false, follow: false },
  };
}

export default async function TrackNumberPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const n = normalizeTrackingNumber(number);

  const shipment = isValidTrackingNumber(n)
    ? await prisma.shipment.findUnique({
        where: { trackingNumber: n },
        include: { events: true, legs: true },
      })
    : null;

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="track-page">
        <section className="track-search-band">
          <div className="rail">
            <TrackSearch initial={formatTrackingNumber(n)} compact />
          </div>
        </section>

        <section className="rail track-results">
          {shipment ? (
            <>
              <p className="sr-only">
                Status: {shipmentStatus(shipment.status).label}
              </p>
              <TrackingResult shipment={shipment} />
            </>
          ) : (
            <div className="track-card track-notfound">
              <SearchX size={32} />
              <h2>No shipment found for {formatTrackingNumber(n)}</h2>
              <p>
                Check the number for typos (it&rsquo;s VC followed by 10 digits). If the shipment was just booked, tracking may
                not be live yet — <Link href="/quote">contact dispatch</Link> with your quote reference.
              </p>
              <Link className="button dark" href="/track">
                Try another number
              </Link>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
