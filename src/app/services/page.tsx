import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { SERVICES } from "@/lib/site";
import { PublicShell } from "@/components/PublicShell";
import { ServiceIcon } from "@/components/ServiceIcon";
import { CtaPair } from "@/components/CtaPair";

export const metadata: Metadata = {
  title: "Services",
  description: "Sea freight, air freight, road transport, customs clearance, warehousing and project cargo — six ways Vora Cargo moves your cargo to and from Timor-Leste.",
};

export default function ServicesPage() {
  return (
    <PublicShell overHero>
      <section className="hero short">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/sea-freight.jpg" alt="Sea freight at work in Timor-Leste" />
        </div>
        <div className="rail">
          <h1>Services</h1>
          <p className="lead">Six ways we move your cargo. Combine them into one door-to-door shipment.</p>
          <div className="hero-actions">
            <Link className="btn primary" href="/quote">
              Get a quote
            </Link>
            <Link className="btn white" href="/contact">
              Talk to our team
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Choose a service</h2>
              <p>Jump to a service to see what&rsquo;s included and who it suits.</p>
            </div>
          </div>
          <div className="tiles">
            {SERVICES.map((s) => (
              <a key={s.key} className="tile" href={`#${s.key}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image} alt="" loading="lazy" />
                <span className="tile-body">
                  <strong>
                    <ServiceIcon name={s.icon} size={18} /> {s.name}
                  </strong>
                  <small>{s.short}</small>
                </span>
              </a>
            ))}
          </div>

          {SERVICES.map((s, i) => (
            <div key={s.key} id={s.key} className="service-detail" style={{ scrollMarginTop: 80 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt={`${s.name} at work in Timor-Leste`} loading={i === 0 ? "eager" : "lazy"} style={{ order: i % 2 ? 2 : 0 }} />
              <div className="body">
                <ServiceIcon name={s.icon} size={30} />
                <h3>{s.name}</h3>
                <p className="lead" style={{ fontSize: 18 }}>
                  {s.blurb}
                </p>
                <h4>What&rsquo;s included</h4>
                <ul>
                  {s.included.map((x) => (
                    <li key={x}>
                      <Check size={18} /> {x}
                    </li>
                  ))}
                </ul>
                <h4>Good for</h4>
                <div className="chips">
                  {s.goodFor.map((g) => (
                    <span key={g} className="chip" style={{ height: 36, display: "inline-flex", alignItems: "center", cursor: "default" }}>
                      {g}
                    </span>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
                  <Link className="btn primary" href={s.quoteMode ? `/quote?mode=${s.quoteMode}` : "/quote"}>
                    Get a quote
                  </Link>
                  {(s.key === "sea" || s.key === "air" || s.key === "road") && (
                    <Link className="btn outline" href="/schedules">
                      See schedules
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section grey">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>One shipment, every step covered</h2>
              <p>Combine services and we run the whole journey for you, with one contact and one invoice.</p>
            </div>
          </div>
          <div className="numbered">
            {[
              ["Pickup", "We collect from your supplier, factory or office."],
              ["Main move", "Sea, air or road, booked on the best route."],
              ["Customs", "Declarations, duties and release handled for you."],
              ["Delivery", "To your door anywhere in Timor-Leste."],
            ].map(([t, b], i) => (
              <div key={t}>
                <span>0{i + 1}</span>
                <h3>{t}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Compare at a glance</h2>
              <p>Typical times — your quote shows the confirmed schedule for your dates.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Best for</th>
                  <th>Typical time</th>
                  <th>Coverage</th>
                </tr>
              </thead>
              <tbody>
                {SERVICES.map((s) => (
                  <tr key={s.key}>
                    <td>
                      <strong>{s.name}</strong>
                    </td>
                    <td>{s.bestFor}</td>
                    <td>{s.typicalTime}</td>
                    <td>{s.coverage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <CtaPair />
    </PublicShell>
  );
}
