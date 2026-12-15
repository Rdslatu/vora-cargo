import type { Metadata } from "next";
import { CalendarDays, Clock, Tag, User } from "lucide-react";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { MODE_OPTIONS, type ModeValue } from "@/lib/validation";
import { PublicShell } from "@/components/PublicShell";
import { QuoteWizard } from "@/components/QuoteWizard";

export const metadata: Metadata = {
  title: "Get a quote",
  description: "Tell us what you're shipping. We'll reply with a price within one working day — or instantly with a My Vora Cargo account.",
};
export const dynamic = "force-dynamic";

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; origin?: string; destination?: string; industry?: string }>;
}) {
  const sp = await searchParams;
  const customer = await getCurrentCustomer().catch(() => null);
  const mode = MODE_OPTIONS.some((m) => m.value === sp.mode) ? (sp.mode as ModeValue) : undefined;

  return (
    <PublicShell overHero>
      <section className="hero short">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/sea-freight.jpg" alt="Stevedore guiding a container lift at the port" />
        </div>
        <div className="rail">
          <h1>Get a quote</h1>
          <p className="lead">Tell us what you&rsquo;re shipping. We&rsquo;ll reply with a price within one working day.</p>
        </div>
      </section>

      <section className="section tight">
        <div className="rail">
          <QuoteWizard initial={{ mode, origin: sp.origin, destination: sp.destination, industry: sp.industry }} customer={customer} />
        </div>
      </section>

      <section className="section blue">
        <div className="rail">
          <div className="section-head">
            <h2>What you get with every quote</h2>
          </div>
          <div className="grid-4">
            {[
              [Tag, "One clear price", "Freight, customs and delivery in one figure, with no hidden fees."],
              [Clock, "Fast reply", "A price within one working day, or instantly with a verified account."],
              [CalendarDays, "Next departures", "We include the next sailing, flight or truck run that fits your date."],
              [User, "A real person", "Your quote comes from our Dili team, ready to answer questions."],
            ].map(([Icon, t, b], i) => {
              const I = Icon as typeof Tag;
              return (
                <div key={String(t)} className={`card ${i === 3 ? "navy" : "blue-dark"}`}>
                  <I size={30} className="icon" />
                  <h3>{String(t)}</h3>
                  <p>{String(b)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
