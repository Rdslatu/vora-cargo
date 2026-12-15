import Link from "next/link";
import { ArrowRight, ChevronRight, FileText, MapPin, Tag, UserPlus, Users, Map as MapIcon, BookOpen, Receipt, FileUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { COMPANY, INDUSTRIES, TESTIMONIALS } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { PublicShell, ServiceUpdateBar } from "@/components/PublicShell";
import { HeroSearch } from "@/components/HeroSearch";
import { ServiceShowcase } from "@/components/home/ServiceShowcase";
import { HowItWorks } from "@/components/home/HowItWorks";
import { RoutesTable } from "@/components/RoutesTable";
import { ServiceIcon } from "@/components/ServiceIcon";
import { CtaPair } from "@/components/CtaPair";
import { getCurrentCustomer } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

const ARTICLE_TYPE_LABEL: Record<string, string> = { NEWS: "Company news", SERVICE_UPDATE: "Service update", GUIDE: "Guide" };

export default async function HomePage() {
  const [routes, articles, customer] = await Promise.all([
    prisma.route.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], take: 6 }).catch(() => []),
    prisma.article.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 3 }).catch(() => []),
    getCurrentCustomer().catch(() => null),
  ]);

  return (
    <PublicShell overHero>
      {/* ---------- Hero ---------- */}
      <section className="hero tall">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-ship.jpg" alt="Container ship arriving at Dili" fetchPriority="high" />
        </div>
        <div className="rail">
          <h1>Freight to and from Timor-Leste</h1>
          <p className="lead">Sea, air and road. Cleared, delivered and tracked by one team.</p>
          <HeroSearch />
        </div>
      </section>

      <ServiceUpdateBar />

      {/* ---------- Get started ---------- */}
      <section className="section">
        <div className="rail">
          <div className="section-head">
            <h2>Get started with Vora Cargo</h2>
          </div>
          <div className="grid-3">
            <div className="card">
              <MapIcon size={30} className="icon" />
              <h3>New to shipping with us?</h3>
              <p>See how to get a price, book, send documents and track your cargo.</p>
              <Link className="link-arrow" href="/#how-it-works">
                See how it works <ChevronRight size={18} />
              </Link>
            </div>
            <div className="card">
              <UserPlus size={30} className="icon" />
              <h3>Ready to book?</h3>
              <p>Open an account to book, manage and pay for shipments online.</p>
              <Link className="link-arrow" href={customer ? "/account" : "/register"}>
                {customer ? "Open My Vora Cargo" : "Create an account"} <ChevronRight size={18} />
              </Link>
            </div>
            <div className="card">
              <BookOpen size={30} className="icon" />
              <h3>Learn the basics</h3>
              <p>Short guides on customs paperwork, Incoterms and choosing sea or air.</p>
              <Link className="link-arrow" href="/guides">
                Browse guides <ChevronRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Services ---------- */}
      <section className="section" style={{ paddingTop: 0 }} id="services">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>What do you need to move?</h2>
              <p>Pick a service to see how we handle it.</p>
            </div>
          </div>
          <ServiceShowcase />
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section blue" id="how-it-works">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>How it works</h2>
              <p>From price to delivery in four simple steps. Select a step to see it in action.</p>
            </div>
          </div>
          <HowItWorks />
        </div>
      </section>

      {/* ---------- Routes ---------- */}
      <section className="section">
        <div className="rail">
          <div className="section-head">
            <h2>Routes from Dili</h2>
          </div>
          <RoutesTable routes={routes} compact />
          <p className="table-note">
            Departure days and transit times are typical for each route. <Link href="/schedules">See the full schedule</Link>
          </p>
        </div>
      </section>

      {/* ---------- Industries ---------- */}
      <section className="section grey">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Whatever you move, we know it</h2>
              <p>Teams who know the paperwork, permits and handling your cargo needs.</p>
            </div>
          </div>
          <div className="grid-3">
            {INDUSTRIES.map((ind) => (
              <Link key={ind.name} className="card row" href={`/quote?industry=${encodeURIComponent(ind.name)}`}>
                <span className="icon-box">
                  <ServiceIcon name={ind.icon} size={24} />
                </span>
                <span>
                  <h3>{ind.name}</h3>
                  <p>{ind.blurb}</p>
                </span>
                <ChevronRight size={20} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- My Vora Cargo ---------- */}
      <section className="section">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Manage every shipment online</h2>
              <p>My Vora Cargo puts prices, bookings, documents and invoices in one account.</p>
            </div>
          </div>
          <div className="grid-2" style={{ gridTemplateColumns: "2fr 1fr 1fr" }}>
            <div className="card" style={{ gridColumn: "1" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Users size={26} /> Existing customer
              </h3>
              <p>Log in to see your shipments, documents and invoices.</p>
              <div>
                <Link className="btn white" href={customer ? "/account" : "/login"} style={{ border: "1px solid #c7d3e6" }}>
                  {customer ? "Open My Vora Cargo" : "Log in"}
                </Link>
              </div>
            </div>
            <div className="card">
              <Tag size={26} className="icon" />
              <h4>Quote and book</h4>
              <p>Get a price and confirm in minutes.</p>
            </div>
            <div className="card">
              <MapPin size={26} className="icon" />
              <h4>Track in real time</h4>
              <p>Every milestone from pickup to delivery.</p>
            </div>
            <div className="card" style={{ gridColumn: "1" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <UserPlus size={26} /> New to Vora Cargo?
              </h3>
              <p>Free account. Instant prices once verified, full shipment history and online payments.</p>
              <div>
                <Link className="btn primary" href="/register">
                  Register now
                </Link>
              </div>
            </div>
            <div className="card">
              <FileUp size={26} className="icon" />
              <h4>Shipping documents</h4>
              <p>Upload and download bills of lading.</p>
            </div>
            <div className="card">
              <Receipt size={26} className="icon" />
              <h4>Invoices and payments</h4>
              <p>Check charges and pay online.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Stats ---------- */}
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

      {/* ---------- Testimonials ---------- */}
      <section className="section">
        <div className="rail">
          <div className="section-head">
            <h2>What our customers say</h2>
          </div>
          <div className="grid-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="quote-card" style={{ margin: 0 }}>
                <span className="mark" aria-hidden="true">
                  &rdquo;
                </span>
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  <cite>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </cite>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- News ---------- */}
      <section className="section grey">
        <div className="rail">
          <div className="section-head">
            <h2>News and service updates</h2>
            <Link className="link-arrow" href="/news">
              See all news <ChevronRight size={18} />
            </Link>
          </div>
          {articles.length === 0 ? (
            <div className="empty">
              <strong>No news yet</strong>Published articles from the admin appear here.
            </div>
          ) : (
            <div className="grid-3">
              {articles.map((a) => (
                <article key={a.id} className="news-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.image ?? "/images/hero-ship.jpg"} alt="" loading="lazy" />
                  <div className="body">
                    <small>
                      {ARTICLE_TYPE_LABEL[a.type] ?? a.type}, {formatDate(a.publishedAt)}
                    </small>
                    <h3>{a.title}</h3>
                    <Link className="link-arrow" href={`/${a.type === "GUIDE" ? "guides" : "news"}/${a.slug}`}>
                      Read more <ArrowRight size={18} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaPair customer={!!customer} />
      <span className="sr-only">
        <FileText size={1} />
      </span>
    </PublicShell>
  );
}
