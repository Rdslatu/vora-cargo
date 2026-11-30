import { serviceLabel, statusLabel } from "@/lib/validation";

export function StatusBadge({ status }: { status: string }) {
  return <span className={`a-badge ${status}`}>{statusLabel(status)}</span>;
}

export function ServiceBadge({ service }: { service: string }) {
  return <span className="a-badge service">{serviceLabel(service)}</span>;
}
