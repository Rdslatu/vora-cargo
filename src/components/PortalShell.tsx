import Link from "next/link";
import { PublicShell } from "./PublicShell";
import { PortalNav } from "./PortalNav";
import type { CurrentCustomer } from "@/lib/customer-auth";

export function PortalShell({
  customer,
  title,
  subtitle,
  actions,
  children,
}: {
  customer: CurrentCustomer;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PublicShell>
      <section className="portal-head">
        <div className="rail">
          <div>
            <small>
              My Vora Cargo{customer.company ? `, ${customer.company}` : ""} {customer.verified ? "· Verified" : "· Pending verification"}
            </small>
            <h1>{title}</h1>
            {subtitle && <p style={{ marginTop: 6, color: "rgba(255,255,255,0.85)" }}>{subtitle}</p>}
          </div>
          <div className="actions">
            {actions ?? (
              <>
                <Link className="btn primary" href="/quote">
                  New booking
                </Link>
                <Link className="btn outline-white" href="/track">
                  Track
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
      <PortalNav />
      <section className="section tight">
        <div className="rail">{children}</div>
      </section>
    </PublicShell>
  );
}
