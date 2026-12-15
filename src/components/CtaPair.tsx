import Link from "next/link";
import { CircleHelp, Package } from "lucide-react";

/** The two large cards that close most public pages. */
export function CtaPair({ customer = false }: { customer?: boolean }) {
  return (
    <section className="section">
      <div className="rail cta-pair">
        <div className="card">
          <Package size={32} className="icon" />
          <h3>Book and manage your shipments online</h3>
          <p>Quotes, bookings, documents and invoices in your My Vora Cargo account.</p>
          <div>
            <Link className="btn primary" href={customer ? "/account" : "/login"}>
              {customer ? "Open My Vora Cargo" : "Log in"}
            </Link>
          </div>
        </div>
        <div className="card">
          <CircleHelp size={32} className="icon" />
          <h3>Questions about a shipment?</h3>
          <p>Our Dili team can help with bookings, paperwork and deliveries.</p>
          <div>
            <Link className="btn white" href="/contact" style={{ border: "1px solid #c7d3e6" }}>
              Contact customer service
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
