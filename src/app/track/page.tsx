import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackSearch } from "@/components/TrackSearch";
import { isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

export const metadata: Metadata = {
  title: "Track & Trace",
  description: "Track your Vora Cargo shipment. Enter your tracking number to see the latest status, route details and full event history.",
  alternates: { canonical: "/track" },
};

const FAQ = [
  {
    q: "What is a tracking number & where can I find it?",
    a: "Every Vora Cargo shipment gets a tracking number that starts with VC followed by 10 digits, e.g. VC 4821 0937 55. You'll find it in the booking confirmation email from our dispatch team and on your bill of lading.",
  },
  {
    q: "When will my tracking information appear?",
    a: "Tracking is live as soon as dispatch creates the shipment. The first scan appears when the driver picks up the freight; further scans follow at each facility and on delivery.",
  },
  {
    q: "Why is my tracking number not working?",
    a: "Check for typos — the number is VC plus exactly 10 digits, spaces and dashes don't matter. If it still isn't found, the shipment may not be created yet; contact dispatch with your quote reference (VC-XXXXXX).",
  },
  {
    q: "I don't have my tracking number. Can I still track my shipment?",
    a: "Yes. Email dispatch@voracargo.com or call +1 (555) 010-0200 with your company name and quote reference and we'll send the tracking link.",
  },
];

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ number?: string; q?: string }> }) {
  const { number, q } = await searchParams;
  const raw = number ?? q;
  if (raw) {
    const n = normalizeTrackingNumber(raw);
    if (isValidTrackingNumber(n)) redirect(`/track/${n}`);
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="track-page">
        <section className="track-hero rail">
          <p className="eyebrow">Vora Cargo</p>
          <h1>Track &amp; Trace</h1>
        </section>
        <section className="track-search-band">
          <div className="rail">
            <TrackSearch initial={raw ?? ""} />
            {raw && <p className="field-error" style={{ marginTop: 8 }}>&ldquo;{raw}&rdquo; isn&rsquo;t a valid Vora Cargo tracking number.</p>}
          </div>
        </section>
        <section className="faq-section rail" style={{ paddingTop: 56 }}>
          <div className="accent-line">
            <h2>Frequently asked questions</h2>
          </div>
          <div className="faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <Plus size={20} />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
