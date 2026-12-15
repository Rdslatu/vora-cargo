import { shipmentStatus } from "@/lib/tracking";

const CLASS: Record<string, string> = {
  BOOKED: "NEW",
  CARGO_RECEIVED: "REVIEWING",
  DEPARTED: "QUOTED",
  ARRIVED: "QUOTED",
  CUSTOMS_CLEARED: "QUOTED",
  OUT_FOR_DELIVERY: "QUOTED",
  DELIVERED: "BOOKED",
  ON_HOLD: "HOLD",
  CANCELLED: "CLOSED",
};

export function ShipmentStatusBadge({ status }: { status: string }) {
  return <span className={`a-badge ${CLASS[status] ?? "CLOSED"}`}>{shipmentStatus(status).label}</span>;
}

export function InvoiceBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    DRAFT: ["Draft", "CLOSED"],
    ISSUED: ["Issued", "REVIEWING"],
    PAYMENT_PENDING: ["Payment pending", "QUOTED"],
    PAID: ["Paid", "BOOKED"],
    CANCELLED: ["Cancelled", "CLOSED"],
  };
  const [label, cls] = map[status] ?? [status, "CLOSED"];
  return <span className={`a-badge ${cls}`}>{label}</span>;
}

export function DocBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    REQUESTED: ["Requested", "HOLD"],
    UPLOADED: ["Uploaded", "QUOTED"],
    APPROVED: ["Approved", "BOOKED"],
    REJECTED: ["Rejected", "HOLD"],
  };
  const [label, cls] = map[status] ?? [status, "CLOSED"];
  return <span className={`a-badge ${cls}`}>{label}</span>;
}
