import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check, FileText, Landmark, Search } from "lucide-react";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { extraLabel, modeLabel, parseExtras } from "@/lib/validation";
import { COMPANY } from "@/lib/site";
import { PublicShell } from "@/components/PublicShell";
import { QuotePill } from "@/components/StatusPill";
import { acceptQuoteAction } from "@/app/account/actions";

export const metadata: Metadata = { title: "Book your shipment", robots: { index: false } };
export const dynamic = "force-dynamic";

const STEPS = [
  ["Review", Search],
  ["Documents", FileText],
  ["Payment", Landmark],
  ["Confirmed", Check],
] as const;

export default async function BookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const me = await requireCustomer();
  const { id: idParam } = await params;
  const { error } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const q = await prisma.quoteRequest.findFirst({ where: { id, customerId: me.id }, include: { shipments: { select: { id: true }, take: 1 } } });
  if (!q) notFound();
  if (q.status === "BOOKED" && q.shipments[0]) redirect(`/book/${q.id}/confirmed?shipment=${q.shipments[0].id}`);

  const priced = q.status === "QUOTED" && q.priceTotal !== null;
  const extras = parseExtras(q.extras);

  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>Book your shipment</h1>
        <p>Check the details, accept the price and we&rsquo;ll create your booking with a tracking number. Documents and payment follow in My Vora Cargo.</p>
      </section>

      <section className="section tight">
        <div className="rail">
          <ol className="wizard-steps" style={{ marginTop: 0 }}>
            {STEPS.map(([label, Icon], i) => (
              <li key={label} className={i === 0 ? "active" : ""}>
                <span className="ring">
                  <Icon size={22} />
                </span>
                <span>
                  <small>Step {i + 1}</small>
                  <strong>{label}</strong>
                </span>
              </li>
            ))}
          </ol>

          <div className="wizard">
            <div className="wizard-panel">
              {error === "accept" && <div className="form-banner" style={{ marginBottom: 18 }}>Please accept the terms to continue.</div>}
              {error === "notquoted" && <div className="form-banner" style={{ marginBottom: 18 }}>This quote isn&rsquo;t ready to book yet.</div>}
              {error === "retry" && <div className="form-banner" style={{ marginBottom: 18 }}>Something went wrong creating the booking. Please try again.</div>}

              <h2>Check your booking</h2>
              <p className="muted" style={{ marginBottom: 20 }}>
                Quote <strong>{q.reference}</strong> <QuotePill status={q.status} />. Make sure everything is right before you continue.
              </p>

              <dl className="detail-table" style={{ padding: 0, background: "transparent", marginBottom: 24 }}>
                <div>
                  <dt>Mode</dt>
                  <dd>
                    {modeLabel(q.mode)}
                    {q.containerSize ? ` (${q.containerSize})` : ""}
                  </dd>
                </div>
                <div>
                  <dt>From</dt>
                  <dd>{q.origin}</dd>
                </div>
                <div>
                  <dt>To</dt>
                  <dd>{q.destination}</dd>
                </div>
                <div>
                  <dt>Cargo</dt>
                  <dd>
                    {q.commodity}
                    {q.pieces ? `, ${q.pieces} pcs` : ""}
                    {q.weightKg ? `, ${q.weightKg} kg` : ""}
                  </dd>
                </div>
                <div>
                  <dt>Ready on</dt>
                  <dd>{q.readyDate ? formatDate(q.readyDate, { timeZone: "UTC" }) : "Flexible"}</dd>
                </div>
                {q.nextDeparture && (
                  <div>
                    <dt>Next departure</dt>
                    <dd>{q.nextDeparture}</dd>
                  </div>
                )}
                {extras.length > 0 && (
                  <div>
                    <dt>Extras</dt>
                    <dd>{extras.map(extraLabel).join(", ")}</dd>
                  </div>
                )}
              </dl>

              {q.quoteNote && (
                <div className="card white" style={{ marginBottom: 24 }}>
                  <strong>From our team</strong>
                  <p style={{ whiteSpace: "pre-wrap" }}>{q.quoteNote}</p>
                </div>
              )}

              {priced ? (
                <form className="form" action={acceptQuoteAction.bind(null, q.id)}>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="b-pickup">Pickup address (if different)</label>
                      <input id="b-pickup" name="pickupAddress" maxLength={180} placeholder={q.origin} />
                    </div>
                    <div className="field">
                      <label htmlFor="b-delivery">Delivery address (if different)</label>
                      <input id="b-delivery" name="deliveryAddress" maxLength={180} placeholder={q.destination} />
                    </div>
                    <div className="field full">
                      <label htmlFor="b-ref">Your reference / PO number</label>
                      <input id="b-ref" name="reference" maxLength={80} />
                    </div>
                  </div>
                  <label className="check">
                    <input type="checkbox" name="accept" required />
                    <span>
                      I accept the price of <strong>{formatMoney(q.priceTotal, q.currency)}</strong> and the{" "}
                      <Link href="/legal/terms" target="_blank">
                        terms of service
                      </Link>
                      .
                    </span>
                  </label>
                  <div className="wizard-nav">
                    <Link className="btn outline" href="/account/quotes">
                      Back
                    </Link>
                    <button className="btn primary lg" type="submit">
                      Confirm booking
                    </button>
                  </div>
                </form>
              ) : (
                <div className="card white">
                  <h3>Price not confirmed yet</h3>
                  <p>Our team is pricing this request. You&rsquo;ll be able to book here as soon as it&rsquo;s ready — usually within one working day.</p>
                  <div>
                    <Link className="btn outline" href="/account/quotes">
                      Back to quotes
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <aside>
              <div className="price-box">
                <h3>Price</h3>
                {priced ? (
                  <>
                    <div>
                      <span>Freight</span>
                      <span>{formatMoney(q.priceFreight ?? q.priceTotal, q.currency)}</span>
                    </div>
                    {q.priceCustoms !== null && (
                      <div>
                        <span>Customs clearance</span>
                        <span>{formatMoney(q.priceCustoms, q.currency)}</span>
                      </div>
                    )}
                    {q.priceDelivery !== null && (
                      <div>
                        <span>Pickup and delivery</span>
                        <span>{formatMoney(q.priceDelivery, q.currency)}</span>
                      </div>
                    )}
                    <div className="total">
                      <span>Total</span>
                      <span>{formatMoney(q.priceTotal, q.currency)}</span>
                    </div>
                    <small>Duties and taxes are invoiced at cost after customs assessment.{q.validUntil ? ` Price valid until ${formatDate(q.validUntil, { timeZone: "UTC" })}.` : ""}</small>
                  </>
                ) : (
                  <small>Pending — our team is confirming the price.</small>
                )}
              </div>
              <div className="side-card">
                <h3>Need a hand?</h3>
                <p>
                  Call our Dili team on {COMPANY.phone} or message us on WhatsApp.
                </p>
                <div>
                  <Link className="btn white" href={`/contact?topic=quote&subject=${encodeURIComponent(`Quote ${q.reference}`)}`} style={{ border: "1px solid #c7d3e6" }}>
                    Contact us
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
