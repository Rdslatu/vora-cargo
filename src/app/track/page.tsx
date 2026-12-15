import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/PublicShell";
import { HeroSearch } from "@/components/HeroSearch";
import { CtaPair } from "@/components/CtaPair";
import { isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

export const metadata: Metadata = {
  title: "Track a shipment",
  description: "See where your cargo is now and what happens next. Enter your Vora Cargo tracking, booking or container number.",
};
export const dynamic = "force-dynamic";

const FAQ = [
  ["What is a tracking number and where can I find it?", "Every booking gets a Vora Cargo number that starts with VC followed by 10 digits, e.g. VC 4821 0937 56. It's in your booking confirmation email, on the bill of lading and in My Vora Cargo."],
  ["When will my tracking information appear?", "As soon as our team confirms the booking. The next scan appears when we receive your cargo, then at departure, arrival, customs release and delivery."],
  ["Why is my number not working?", "Check for typos — spaces and dashes don't matter, but it must be VC plus exactly 10 digits. If the shipment was only just booked, give it a few minutes, or contact us with your quote reference."],
  ["I don't have my number. Can I still track my shipment?", "Yes — log in to My Vora Cargo to see every shipment on your account, or message our Dili team with your company name and the route."],
];

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ number?: string; q?: string }> }) {
  const { number, q } = await searchParams;
  const raw = number ?? q;
  if (raw) {
    const n = normalizeTrackingNumber(raw);
    if (isValidTrackingNumber(n)) redirect(`/track/${n}`);
  }
  const sample = await prisma.shipment.findFirst({ orderBy: { updatedAt: "desc" }, select: { trackingNumber: true } }).catch(() => null);

  return (
    <PublicShell overHero>
      <section className="hero">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-ship.jpg" alt="Container ship arriving at Dili" />
        </div>
        <div className="rail">
          <h1>Track a shipment</h1>
          <p className="lead">See where your cargo is now and what happens next.</p>
          <HeroSearch only="track" />
          {raw && (
            <p style={{ marginTop: 12, color: "#ffd7d7", fontWeight: 700 }}>
              &ldquo;{raw}&rdquo; isn&rsquo;t a valid Vora Cargo tracking number.
            </p>
          )}
          {sample && (
            <p style={{ marginTop: 14, color: "rgba(255,255,255,0.85)" }}>
              No reference yet?{" "}
              <a href={`/track/${sample.trackingNumber}`} style={{ textDecoration: "underline", fontWeight: 700 }}>
                Try a sample shipment
              </a>
            </p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <h2>Frequently asked questions</h2>
          </div>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span className="plus">
                    <Plus size={18} />
                  </span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <CtaPair />
    </PublicShell>
  );
}
