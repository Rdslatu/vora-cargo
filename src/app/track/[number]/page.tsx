import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { PublicShell } from "@/components/PublicShell";
import { HeroSearch } from "@/components/HeroSearch";
import { TrackingResult } from "@/components/TrackingResult";
import { CtaPair } from "@/components/CtaPair";
import { formatTrackingNumber, isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const { number } = await params;
  return { title: `Track ${formatTrackingNumber(normalizeTrackingNumber(number))}`, robots: { index: false, follow: false } };
}

export default async function TrackNumberPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const n = normalizeTrackingNumber(number);
  const [shipment, customer] = await Promise.all([
    isValidTrackingNumber(n) ? prisma.shipment.findUnique({ where: { trackingNumber: n }, include: { events: true, legs: true } }) : null,
    getCurrentCustomer().catch(() => null),
  ]);

  return (
    <PublicShell overHero>
      <section className="hero short" style={{ minHeight: 360 }}>
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-ship.jpg" alt="" />
        </div>
        <div className="rail" style={{ padding: "48px 0 40px" }}>
          <h1 style={{ fontSize: "clamp(32px, 4vw, 52px)" }}>Track a shipment</h1>
          <HeroSearch only="track" />
        </div>
      </section>

      <section className="section">
        <div className="rail">
          {shipment ? (
            <TrackingResult shipment={shipment} signedIn={!!customer} />
          ) : (
            <div className="empty" style={{ padding: 56 }}>
              <SearchX size={36} style={{ margin: "0 auto 12px" }} />
              <strong>No shipment found for {formatTrackingNumber(n)}</strong>
              Check the number for typos (VC followed by 10 digits). If it was only just booked, give it a few minutes, or{" "}
              <Link href="/contact" className="link-ul">
                contact our team
              </Link>
              .
            </div>
          )}
        </div>
      </section>
      <CtaPair customer={!!customer} />
    </PublicShell>
  );
}
