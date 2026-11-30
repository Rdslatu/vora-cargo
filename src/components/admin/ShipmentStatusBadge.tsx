import { shipmentStatus } from "@/lib/tracking";

const CLASS: Record<string, string> = {
  CREATED: "NEW",
  PICKED_UP: "REVIEWING",
  IN_TRANSIT: "QUOTED",
  OUT_FOR_DELIVERY: "QUOTED",
  DELIVERED: "BOOKED",
  ON_HOLD: "HOLD",
  CANCELLED: "CLOSED",
};

export function ShipmentStatusBadge({ status }: { status: string }) {
  return <span className={`a-badge ${CLASS[status] ?? "CLOSED"}`}>{shipmentStatus(status).label}</span>;
}
