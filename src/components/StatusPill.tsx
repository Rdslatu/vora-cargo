import { customerStatus } from "@/lib/tracking";
import { statusLabel } from "@/lib/validation";

export function ShipmentPill({ status, docsNeeded = false }: { status: string; docsNeeded?: boolean }) {
  const label = customerStatus(status, docsNeeded);
  const cls = docsNeeded ? "amber" : status === "DELIVERED" ? "green" : status === "ON_HOLD" ? "amber" : status === "CANCELLED" ? "grey" : "";
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function QuotePill({ status }: { status: string }) {
  const cls = status === "QUOTED" ? "green" : status === "BOOKED" ? "" : status === "CLOSED" ? "grey" : "amber";
  const label = status === "NEW" || status === "REVIEWING" ? "Being priced" : status === "QUOTED" ? "Price ready" : statusLabel(status);
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function InvoicePill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    DRAFT: ["Draft", "grey"],
    ISSUED: ["Due", "amber"],
    PAYMENT_PENDING: ["Payment pending", ""],
    PAID: ["Paid", "green"],
    CANCELLED: ["Cancelled", "grey"],
  };
  const [label, cls] = map[status] ?? [status, "grey"];
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function DocumentPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    REQUESTED: ["Needed", "red"],
    UPLOADED: ["Uploaded", ""],
    APPROVED: ["Approved", "green"],
    REJECTED: ["Please re-upload", "red"],
  };
  const [label, cls] = map[status] ?? [status, "grey"];
  return <span className={`pill ${cls}`}>{label}</span>;
}
