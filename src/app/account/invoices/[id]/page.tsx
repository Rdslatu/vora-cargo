import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Landmark, Upload } from "lucide-react";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { COMPANY } from "@/lib/site";
import { PortalShell } from "@/components/PortalShell";
import { InvoicePill } from "@/components/StatusPill";
import { DocumentUpload } from "@/components/DocumentUpload";
import { reportPaymentAction } from "@/app/account/actions";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reported?: string }> }) {
  const me = await requireCustomer();
  const { id: idParam } = await params;
  const { reported } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const inv = await prisma.invoice.findFirst({
    where: { id, shipment: { customerId: me.id } },
    include: { shipment: { select: { id: true, trackingNumber: true, origin: true, destination: true, description: true } } },
  });
  if (!inv || inv.status === "DRAFT") notFound();
  const lines = (Array.isArray(inv.lines) ? inv.lines : []) as { label: string; amount: number | string }[];

  return (
    <PortalShell
      customer={me}
      title={`Invoice ${inv.number}`}
      subtitle={`Shipment ${formatTrackingNumber(inv.shipment.trackingNumber)} · ${inv.shipment.origin.split(",")[0]} to ${inv.shipment.destination.split(",")[0]}`}
      actions={
        <Link className="btn outline-white" href="/account/invoices">
          All invoices
        </Link>
      }
    >
      {reported && (
        <div className="form-banner ok" style={{ marginBottom: 24 }}>
          Thanks — we&rsquo;ve noted your transfer. The invoice shows as paid once our finance team matches it, usually within one working day.
        </div>
      )}
      <div className="wizard">
        <div>
          <div className="price-box">
            <h3 style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              Charges <InvoicePill status={inv.status} />
            </h3>
            {lines.map((l, i) => (
              <div key={i}>
                <span>{l.label}</span>
                <span>{formatMoney(l.amount, inv.currency)}</span>
              </div>
            ))}
            <div className="total">
              <span>Total</span>
              <span>{formatMoney(inv.total, inv.currency)}</span>
            </div>
            <small>
              Issued {formatDate(inv.issuedAt)}
              {inv.dueDate ? ` · Due ${formatDate(inv.dueDate, { timeZone: "UTC" })}` : ""}
              {inv.paidAt ? ` · Paid ${formatDate(inv.paidAt)}` : ""}
              {inv.note ? ` · ${inv.note}` : ""}
            </small>
          </div>

          {inv.status === "ISSUED" && (
            <div className="card" style={{ marginTop: 12 }}>
              <Landmark size={28} className="icon" />
              <h3>Pay by bank transfer</h3>
              <p>
                Transfer the total to the account below and quote <strong>{inv.number}</strong> as the payment reference. Then tell us below so we can match it quickly.
              </p>
              <dl className="detail-table" style={{ padding: 0, background: "transparent" }}>
                <div>
                  <dt>Bank</dt>
                  <dd>{COMPANY.bank.name}</dd>
                </div>
                <div>
                  <dt>Account name</dt>
                  <dd>{COMPANY.bank.accountName}</dd>
                </div>
                <div>
                  <dt>Account number</dt>
                  <dd>{COMPANY.bank.accountNumber}</dd>
                </div>
                <div>
                  <dt>Reference</dt>
                  <dd>{inv.number}</dd>
                </div>
              </dl>
              <form action={reportPaymentAction.bind(null, inv.id)} className="form" style={{ marginTop: 8 }}>
                <div className="field">
                  <label htmlFor="payref">Your bank reference or transfer date</label>
                  <input id="payref" name="paymentRef" maxLength={120} placeholder="e.g. BNU transfer 14 Dec, ref 88213" />
                </div>
                <div>
                  <button className="btn primary" type="submit">
                    I&rsquo;ve paid this invoice
                  </button>
                </div>
              </form>
            </div>
          )}
          {inv.status === "PAYMENT_PENDING" && (
            <div className="card" style={{ marginTop: 12 }}>
              <h3>Payment being matched</h3>
              <p>We&rsquo;re checking your transfer{inv.paymentRef ? ` (${inv.paymentRef})` : ""}. You&rsquo;ll see this invoice marked as paid once it&rsquo;s confirmed.</p>
            </div>
          )}
        </div>
        <aside>
          <div className="side-card" style={{ marginTop: 0 }}>
            <Upload size={26} />
            <h3>Attach proof of payment</h3>
            <p>Optional, but it speeds up matching — a screenshot or PDF of the transfer.</p>
            <DocumentUpload shipmentId={inv.shipment.id} defaultType="PROOF_OF_PAYMENT" compact />
          </div>
          <div className="side-card">
            <h3>Questions about this invoice?</h3>
            <p>Email {COMPANY.supportEmail} or call {COMPANY.phone} and quote {inv.number}.</p>
            <div>
              <Link className="btn white" href={`/contact?topic=billing&subject=${encodeURIComponent(`Invoice ${inv.number}`)}`} style={{ border: "1px solid #c7d3e6" }}>
                Contact billing
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}
