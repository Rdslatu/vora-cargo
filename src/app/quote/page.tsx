import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PackageCheck, Plus, Route, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { QuoteForm } from "@/components/QuoteForm";

export const metadata: Metadata = {
  title: "Request a Freight Quote",
  description:
    "Tell Vora Cargo about your next shipment. Request full truckload, LTL, or refrigerated freight capacity across Texas and the Southwest, with no obligation.",
  alternates: { canonical: "/quote" },
};

const FAQ = [
  {
    q: "What do I need for a freight quote?",
    a: "Share your pickup and delivery locations, freight type, weight, pallet count, and preferred pickup date. For refrigerated freight, include the required temperature. If you're still finalizing details, add a note and we'll discuss them with you.",
  },
  {
    q: "Can you handle a lane outside the main service area?",
    a: "Our focus is Texas and the Southwest. Share your origin and destination, including any lane outside that area, and our team will review available capacity before confirming service.",
  },
  {
    q: "Does submitting a quote book a truck?",
    a: "No. This is a freight inquiry, not a booking or a binding price. Our team reviews your requirements and confirms rate, capacity, timing, and any special handling directly with you.",
  },
];

export default function QuotePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <section id="top" className="page-intro quote-intro">
          <div className="rail">
            <Link className="back-link" href="/">
              <ArrowLeft size={15} /> Back to Vora Cargo
            </Link>
            <div className="intro-grid">
              <div>
                <p className="eyebrow">Request a freight quote</p>
                <h1>
                  Your load.
                  <br />
                  Our next mile.
                </h1>
                <p>
                  Give us the details. We&rsquo;ll review your lane, match the right equipment,
                  and get back to you with the next steps.
                </p>
              </div>
              <div className="quote-process">
                <div>
                  <PackageCheck size={22} />
                  <span>
                    <strong>01 / Tell us about your freight</strong>
                    <small>Locations, load details, and timing.</small>
                  </span>
                </div>
                <div>
                  <Route size={22} />
                  <span>
                    <strong>02 / We review your requirements</strong>
                    <small>The right capacity for the right lane.</small>
                  </span>
                </div>
                <div>
                  <ShieldCheck size={22} />
                  <span>
                    <strong>03 / Confirm the details together</strong>
                    <small>No payment. No obligation. Just a conversation.</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="form-section rail">
          <QuoteForm />
        </section>

        <section className="faq-section rail">
          <div className="accent-line">
            <p className="eyebrow">Questions, answered</p>
            <h2>A few things worth knowing.</h2>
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
