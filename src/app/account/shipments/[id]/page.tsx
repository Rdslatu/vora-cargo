import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText } from "lucide-react";
import { requireCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { formatTrackingNumber } from "@/lib/tracking";
import { documentTypeLabel } from "@/lib/documents";
import { PortalShell } from "@/components/PortalShell";
import { TrackingResult } from "@/components/TrackingResult";
import { DocumentUpload } from "@/components/DocumentUpload";
import { DocumentPill, InvoicePill } from "@/components/StatusPill";

export const metadata: Metadata = { title: "Shipment", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MyShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCustomer();
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const s = await prisma.shipment.findFirst({
    where: { id, customerId: me.id },
    include: { events: true, legs: true, documents: { orderBy: [{ status: "asc" }, { createdAt: "desc" }] }, invoices: { orderBy: { issuedAt: "desc" } } },
  });
  if (!s) notFound();

  const requested = s.documents.filter((d) => d.status === "REQUESTED" || d.status === "REJECTED");
  const files = s.documents.filter((d) => d.storedName);

  return (
    <PortalShell
      customer={me}
      title={`Shipment ${formatTrackingNumber(s.trackingNumber)}`}
      subtitle={`${s.origin} → ${s.destination}`}
      actions={
        <>
          <Link className="btn outline-white" href="/account/shipments">
            All shipments
          </Link>
          <Link className="btn primary" href={`/track/${s.trackingNumber}`} target="_blank">
            Public tracking page
          </Link>
        </>
      }
    >
      {requested.length > 0 && (
        <div className="form-banner" style={{ marginBottom: 24 }}>
          <strong>Action needed:</strong> {requested.length} document{requested.length === 1 ? "" : "s"} needed for customs.{" "}
          <a href="#documents" className="link-ul">
            Upload now
          </a>
        </div>
      )}

      <TrackingResult shipment={s} customerView signedIn />

      <div className="portal-section" id="documents" style={{ marginTop: 40, scrollMarginTop: 80 }}>
        <div className="section-head">
          <div>
            <h2>Documents</h2>
            <p>Upload what customs needs and download what we prepare for you.</p>
          </div>
        </div>

        {requested.length > 0 && (
          <div className="doc-list" style={{ marginBottom: 16 }}>
            {requested.map((d) => (
              <div key={d.id} className="doc" style={{ gridTemplateColumns: "1fr", background: "#fff4d6" }}>
                <div>
                  <strong>
                    {d.title} <DocumentPill status={d.status} />
                  </strong>
                  <small>
                    {documentTypeLabel(d.type)}
                    {d.neededBy ? ` · Needed by ${formatDate(d.neededBy, { timeZone: "UTC" })}` : ""}
                    {d.note ? ` · ${d.note}` : ""}
                  </small>
                </div>
                <DocumentUpload shipmentId={s.id} documentId={d.id} compact />
              </div>
            ))}
          </div>
        )}

        {files.length === 0 ? (
          <div className="empty" style={{ marginBottom: 16 }}>
            <strong>No files yet</strong>Bills of lading, declarations and invoices appear here as soon as they are ready.
          </div>
        ) : (
          <div className="doc-list" style={{ marginBottom: 16 }}>
            {files.map((d) => (
              <div key={d.id} className="doc">
                <span className="ico">
                  <FileText size={20} />
                </span>
                <div>
                  <strong>
                    {d.title} <DocumentPill status={d.status} />
                  </strong>
                  <small>
                    {documentTypeLabel(d.type)} · {d.fileName} · {d.sizeBytes ? `${formatNumber(Math.round(d.sizeBytes / 1024))} KB` : ""} · {formatDate(d.updatedAt)}
                    {d.uploadedByStaff ? " · from Vora Cargo" : " · uploaded by you"}
                  </small>
                </div>
                <div className="actions">
                  <a className="btn outline sm" href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer">
                    <Download size={14} /> Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        <h3 style={{ fontSize: 17, marginBottom: 8 }}>Add another document</h3>
        <DocumentUpload shipmentId={s.id} />
      </div>

      <div className="portal-section">
        <div className="section-head">
          <h2>Invoices</h2>
        </div>
        {s.invoices.length === 0 ? (
          <div className="empty">
            <strong>No invoices yet</strong>Your invoice is issued once the shipment is cleared.
          </div>
        ) : (
          <div className="action-list">
            {s.invoices.map((inv) => (
              <div key={inv.id}>
                <div>
                  <strong>
                    {inv.number} <InvoicePill status={inv.status} />
                  </strong>
                  <small>{inv.status === "PAID" && inv.paidAt ? `Paid ${formatDate(inv.paidAt)}` : inv.dueDate ? `Due ${formatDate(inv.dueDate, { timeZone: "UTC" })}` : "Due on receipt"}</small>
                </div>
                <span className="amount">{formatMoney(inv.total, inv.currency)}</span>
                <Link className="btn primary sm" href={`/account/invoices/${inv.id}`}>
                  {inv.status === "ISSUED" ? "Pay" : "View"}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
