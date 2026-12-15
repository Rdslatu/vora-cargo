import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Layers, Tag } from "lucide-react";
import { COMPANY } from "@/lib/site";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { PublicShell } from "@/components/PublicShell";
import { LoginForm } from "@/components/CustomerAuthForms";

export const metadata: Metadata = { title: "Log in to My Vora Cargo" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (await getCurrentCustomer().catch(() => null)) redirect(target);

  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>My Vora Cargo</h1>
        <p>Quotes, bookings, documents and invoices in one account.</p>
      </section>
      <section className="section tight">
        <div className="rail auth">
          <div className="auth-panel">
            <nav className="auth-tabs" aria-label="Log in or create account">
              <Link href={`/login?next=${encodeURIComponent(target)}`} className="active">
                Log in
              </Link>
              <Link href={`/register?next=${encodeURIComponent(target)}`}>Create account</Link>
            </nav>
            <h2>Welcome back</h2>
            <p>Log in to see your shipments, documents and invoices.</p>
            <LoginForm next={target} />
            <p className="field-hint" style={{ marginTop: 20 }}>
              Having trouble? Call {COMPANY.phone} or email{" "}
              <a href={`mailto:${COMPANY.supportEmail}`} className="link-ul">
                {COMPANY.supportEmail}
              </a>
              .
            </p>
          </div>
          <div className="auth-side">
            <div className="card">
              <h3>Why open an account</h3>
              <p>Free for every business, NGO and government customer.</p>
            </div>
            <div className="card">
              <Tag size={26} className="icon" />
              <h3>Instant prices</h3>
              <p>See your rates for every route as soon as your account is verified.</p>
            </div>
            <div className="card">
              <Layers size={26} className="icon" />
              <h3>Every shipment in one place</h3>
              <p>Bookings, milestones and documents, all in your dashboard.</p>
            </div>
            <div className="card">
              <CreditCard size={26} className="icon" />
              <h3>Pay online</h3>
              <p>Check charges and settle invoices without visiting the office.</p>
            </div>
            <p className="muted" style={{ fontSize: 15 }}>
              Just want to check a shipment?{" "}
              <Link href="/track" className="link-ul">
                Track without logging in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
