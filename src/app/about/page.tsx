import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, HeartHandshake, MapPinned, Receipt } from "lucide-react";
import { COMPANY } from "@/lib/site";
import { PublicShell } from "@/components/PublicShell";
import { CtaPair } from "@/components/CtaPair";

export const metadata: Metadata = { title: "About Vora Cargo", description: "A Timor-Leste logistics team moving cargo by sea, air and road since 2014." };

const MILESTONES = [
  ["2014", "Founded in Dili", "Two people, one truck and a promise: one reliable partner for the whole journey."],
  ["2016", "First regional sea route", "Weekly consolidated containers from Darwin and Singapore into Dili."],
  ["2019", "Customs brokerage", "Licensed in-house brokers so declarations are lodged before the vessel docks."],
  ["2024", "My Vora Cargo online", "Quotes, bookings, documents and invoices in one account."],
];

export default function AboutPage() {
  return (
    <PublicShell overHero>
      <section className="hero short">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/team.jpg" alt="The Vora Cargo team at the container terminal" />
        </div>
        <div className="rail">
          <h1>About Vora Cargo</h1>
          <p className="lead">A Timor-Leste logistics team moving cargo by sea, air and road.</p>
          <div className="hero-actions">
            <a className="btn primary" href="#story">
              Our story
            </a>
            <Link className="btn white" href="/careers">
              Join the team
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="story">
        <div className="rail split">
          <div>
            <p className="eyebrow">Who we are</p>
            <h2>Built in Dili, for Timor-Leste</h2>
            <p>
              Vora Cargo began in 2014 to give importers in Timor-Leste one reliable partner for the whole journey — from a supplier&rsquo;s
              warehouse overseas to a shop, site or office anywhere in the country.
            </p>
            <p>
              Today our in-house customs brokers, our own delivery fleet and a team that knows every road to the municipalities mean fewer
              handovers, fewer surprises and one person to call.
            </p>
            <div className="actions">
              <Link className="btn primary" href="/services">
                Our services
              </Link>
              <Link className="btn outline" href="/contact">
                Visit our office
              </Link>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/delivery.jpg" alt="Vora Cargo driver making a delivery" loading="lazy" />
        </div>
      </section>

      <section className="section blue">
        <div className="rail stats">
          {COMPANY.stats.map((s) => (
            <div key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <h2>What we stand for</h2>
          </div>
          <div className="grid-4">
            <div className="card">
              <Handshake size={30} className="icon" />
              <h3>Reliable</h3>
              <p>We do what we say, on the date we say, and tell you early if anything changes.</p>
            </div>
            <div className="card">
              <MapPinned size={30} className="icon" />
              <h3>Local know-how</h3>
              <p>Our team knows Dili port, customs and every road to the municipalities.</p>
            </div>
            <div className="card">
              <Receipt size={30} className="icon" />
              <h3>Clear pricing</h3>
              <p>One price for the whole journey, with no hidden fees on the invoice.</p>
            </div>
            <div className="card">
              <HeartHandshake size={30} className="icon" />
              <h3>People first</h3>
              <p>Safe work for our crews and a real person for every customer.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section grey">
        <div className="rail">
          <div className="section-head">
            <h2>Our journey</h2>
          </div>
          <div className="timeline-years">
            {MILESTONES.map(([y, t, b]) => (
              <div key={y}>
                <strong>{y}</strong>
                <h3 style={{ fontSize: 19, marginBottom: 6 }}>{t}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rail cta-pair">
          <div className="card">
            <h3>Visit our Dili office</h3>
            <p>
              {COMPANY.address}. Open {COMPANY.hours}.
            </p>
            <div>
              <a className="btn primary" href={COMPANY.mapsUrl} target="_blank" rel="noreferrer">
                Get directions
              </a>
            </div>
          </div>
          <div className="card">
            <h3>Work with us</h3>
            <p>Operations, customs, sales and driving roles in Dili.</p>
            <div>
              <Link className="btn white" href="/careers" style={{ border: "1px solid #c7d3e6" }}>
                See open roles
              </Link>
            </div>
          </div>
        </div>
      </section>
      <CtaPair />
    </PublicShell>
  );
}
