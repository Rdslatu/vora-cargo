import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Package,
  ShieldCheck,
  Snowflake,
  Truck,
  Warehouse,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function HomePage() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <section id="top" className="hero">
          <div className="rail">
            <div>
              <p className="eyebrow">Texas &amp; the Southwest</p>
              <h1>
                Freight moved
                <br />
                with purpose.
              </h1>
              <p className="lead">
                Vora Cargo runs full truckload, LTL, and refrigerated capacity across Texas and
                the Southwest — with dispatchers who answer the phone and drivers who show up on
                time.
              </p>
              <div className="hero-actions">
                <Link className="button primary" href="/quote">
                  Request a quote <ArrowRight size={17} />
                </Link>
                <Link className="button ghost" href="#services">
                  See our services
                </Link>
              </div>
            </div>
            <div className="hero-stats" aria-label="Company highlights">
              <div>
                <strong>98.6%</strong>
                <small>On-time delivery, trailing 12 months</small>
              </div>
              <div>
                <strong>140+</strong>
                <small>Power units across the fleet</small>
              </div>
              <div>
                <strong>24/7</strong>
                <small>Dispatch and load tracking</small>
              </div>
              <div>
                <strong>6</strong>
                <small>States in the core service area</small>
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="section">
          <div className="rail">
            <div className="section-head">
              <div>
                <p className="eyebrow">Services</p>
                <h2>The right capacity for the right lane.</h2>
              </div>
              <p>
                Whether it&rsquo;s a dedicated dry van, a few pallets riding LTL, or produce that
                needs to stay cold, we match the equipment to the load — not the other way around.
              </p>
            </div>
            <div className="card-grid">
              <article className="card">
                <span className="icon">
                  <Truck size={24} />
                </span>
                <h3>Full truckload</h3>
                <p>
                  Dedicated 53&rsquo; dry vans and flatbeds for shipments that need the whole
                  trailer, direct from dock to dock.
                </p>
              </article>
              <article className="card">
                <span className="icon">
                  <Package size={24} />
                </span>
                <h3>LTL freight</h3>
                <p>
                  Regional less-than-truckload service for palletized freight when you don&rsquo;t
                  need to pay for an entire truck.
                </p>
              </article>
              <article className="card">
                <span className="icon">
                  <Snowflake size={24} />
                </span>
                <h3>Refrigerated</h3>
                <p>
                  Temperature-controlled reefers with continuous monitoring for produce, dairy,
                  pharma, and frozen goods.
                </p>
              </article>
              <article className="card">
                <span className="icon">
                  <Warehouse size={24} />
                </span>
                <h3>Cross-dock &amp; staging</h3>
                <p>
                  Short-term staging in Dallas and San Antonio to consolidate loads and smooth out
                  delivery windows.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="fleet" className="section alt">
          <div className="rail">
            <div className="section-head">
              <div>
                <p className="eyebrow">Our fleet</p>
                <h2>Late-model equipment. Maintained in-house.</h2>
              </div>
              <p>
                Every tractor in the Vora fleet is under five years old and serviced on a fixed
                preventive schedule at our own shops, so your freight isn&rsquo;t waiting on a
                roadside repair.
              </p>
            </div>
            <div className="card-grid">
              <article className="card">
                <h3>Dry van</h3>
                <p>53&rsquo; air-ride trailers, swing and roll-up doors, e-track and load bars on request.</p>
              </article>
              <article className="card">
                <h3>Reefer</h3>
                <p>Multi-temp units with remote telematics and set-point alerts to your inbox.</p>
              </article>
              <article className="card">
                <h3>Flatbed</h3>
                <p>48&rsquo; and 53&rsquo; flatbeds with tarps, chains, and straps for machinery and building materials.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="coverage" className="section">
          <div className="rail coverage">
            <div>
              <p className="eyebrow">Coverage</p>
              <h2>Texas roots. Southwest reach.</h2>
              <ul>
                {[
                  "Texas — statewide, daily lanes between the Triangle cities",
                  "Oklahoma, Louisiana, and Arkansas",
                  "New Mexico and Arizona",
                  "Cross-border staging in Laredo and El Paso",
                  "Lanes outside the core area reviewed case by case",
                ].map((item) => (
                  <li key={item}>
                    <Check size={18} /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="coverage-panel">
              <p className="eyebrow">Need a lane we don&rsquo;t list?</p>
              <h3>Send it over anyway.</h3>
              <p>
                We review every request against available capacity and partner carriers before we
                say yes or no. You&rsquo;ll hear back from a real dispatcher, not an auto-reply.
              </p>
              <Link className="button primary" href="/quote">
                Request a quote <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section id="safety" className="section alt">
          <div className="rail">
            <div className="section-head">
              <div>
                <p className="eyebrow">Safety &amp; compliance</p>
                <h2>Compliance is the job, not a checkbox.</h2>
              </div>
            </div>
            <div className="card-grid">
              <article className="card">
                <span className="icon">
                  <ShieldCheck size={24} />
                </span>
                <h3>Satisfactory FMCSA rating</h3>
                <p>Full ELD compliance, drug &amp; alcohol clearinghouse participation, and annual DOT audits.</p>
              </article>
              <article className="card">
                <span className="icon">
                  <Clock size={24} />
                </span>
                <h3>Driver hours protected</h3>
                <p>Dispatch plans loads around hours-of-service so nobody is pushed to make a window.</p>
              </article>
              <article className="card">
                <span className="icon">
                  <Package size={24} />
                </span>
                <h3>Cargo insured</h3>
                <p>$250K cargo coverage standard, with higher limits available for high-value freight.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="rail">
            <div>
              <h2>Your load. Our next mile.</h2>
              <p>Tell us about your freight and we&rsquo;ll get back within one business day.</p>
            </div>
            <Link className="button dark" href="/quote">
              Request a freight quote <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
