import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MapPin, Plus } from "lucide-react";
import { COMPANY } from "@/lib/site";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { PublicShell } from "@/components/PublicShell";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = { title: "Contact us", description: "Questions about a shipment, a price or paperwork? Our Dili team will help." };
export const dynamic = "force-dynamic";

const FAQ = [
  ["How long does customs clearance take in Dili?", "Most clearances take 1 to 3 working days once we have complete documents. Lodging the declaration before the vessel arrives — which we do for every booking with documents in on time — is what keeps it at the short end."],
  ["Which documents do I need to import goods?", "A commercial invoice and packing list for every shipment, the bill of lading or air waybill (we prepare these), and permits for restricted goods such as food, medicines, chemicals and telecom equipment. NGO and government exemptions need the exemption letter."],
  ["Can you collect from my supplier overseas?", "Yes. Add pickup at origin to your quote and we collect from the supplier's warehouse in Australia, Singapore, Indonesia or elsewhere through our partner network, then consolidate into a container or air shipment to Dili."],
  ["Do you deliver outside Dili?", "Our own trucks deliver to all 13 municipalities and across the border to Kupang. Remote sites are quoted per delivery — tell us the address and we'll plan the route."],
  ["How do I pay my invoice?", "By bank transfer to the account shown on the invoice, or in My Vora Cargo where you can see every invoice and mark a transfer as paid. Card payments are coming soon."],
];

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string; subject?: string }> }) {
  const { topic, subject } = await searchParams;
  const customer = await getCurrentCustomer().catch(() => null);

  return (
    <PublicShell overHero>
      <section className="hero short">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/customer.jpg" alt="Customer receiving a delivery" />
        </div>
        <div className="rail">
          <h1>Contact us</h1>
          <p className="lead">Questions about a shipment, a price or paperwork? Our Dili team will help.</p>
          <div className="hero-actions">
            <a className="btn primary" href="#message">
              Send a message
            </a>
            <a className="btn white" href="#faq">
              Read common questions
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Find it faster</h2>
              <p>Most answers are one click away.</p>
            </div>
          </div>
          <div className="grid-3">
            {[
              ["Track a shipment", "See where your cargo is now.", "/track"],
              ["Get a quote", "Price a new shipment.", "/quote"],
              ["My Vora Cargo", "Documents, invoices and bookings.", customer ? "/account" : "/login"],
            ].map(([t, b, h]) => (
              <Link key={t} className="card row" href={h}>
                <span>
                  <h3>{t}</h3>
                  <p>{b}</p>
                </span>
                <ChevronRight size={20} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section grey" id="message">
        <div className="rail contact-grid">
          <div className="office-card" style={{ background: "#fff" }}>
            <h3>Dili office</h3>
            <dl>
              <div>
                <dt>Address</dt>
                <dd>{COMPANY.address}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={COMPANY.phoneHref}>{COMPANY.phone}</a>
                </dd>
              </div>
              <div>
                <dt>WhatsApp</dt>
                <dd>
                  <a href={COMPANY.whatsappHref} target="_blank" rel="noreferrer">
                    {COMPANY.whatsapp}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
                </dd>
              </div>
              <div>
                <dt>Opening hours</dt>
                <dd>{COMPANY.hours}</dd>
              </div>
            </dl>
            <a className="map" href={COMPANY.mapsUrl} target="_blank" rel="noreferrer">
              <span>
                <MapPin size={28} style={{ margin: "0 auto 8px" }} />
                Open our office location in Google Maps
              </span>
            </a>
          </div>
          <div className="card white" style={{ padding: 40 }}>
            <h2 style={{ fontSize: 32, marginBottom: 8 }}>Send us a message</h2>
            <ContactForm initialTopic={topic ?? "shipment"} initialMessage={subject ? `${subject}\n\n` : ""} customer={customer} />
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="rail">
          <div className="section-head">
            <h2>Common questions</h2>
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
    </PublicShell>
  );
}
