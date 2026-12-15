import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Layers, Tag } from "lucide-react";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { PublicShell } from "@/components/PublicShell";
import { RegisterForm } from "@/components/CustomerAuthForms";

export const metadata: Metadata = { title: "Create a My Vora Cargo account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (await getCurrentCustomer().catch(() => null)) redirect(target);

  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>Create your account</h1>
        <p>Free account. Instant prices once verified, full shipment history and online payments.</p>
      </section>
      <section className="section tight">
        <div className="rail auth">
          <div className="auth-panel">
            <nav className="auth-tabs" aria-label="Log in or create account">
              <Link href={`/login?next=${encodeURIComponent(target)}`}>Log in</Link>
              <Link href={`/register?next=${encodeURIComponent(target)}`} className="active">
                Create account
              </Link>
            </nav>
            <h2>New to Vora Cargo?</h2>
            <p>Takes a minute. Quotes you&rsquo;ve already requested with this email will appear in your account.</p>
            <RegisterForm next={target} />
          </div>
          <div className="auth-side">
            <div className="card">
              <Tag size={26} className="icon" />
              <h3>Instant prices</h3>
              <p>Once our team verifies your account, you see rates for every route instantly.</p>
            </div>
            <div className="card">
              <Layers size={26} className="icon" />
              <h3>Book and upload documents</h3>
              <p>Accept a quote, upload your invoice and packing list, and we take it from there.</p>
            </div>
            <div className="card">
              <CreditCard size={26} className="icon" />
              <h3>Invoices in one place</h3>
              <p>Every charge, due date and payment on one page.</p>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
