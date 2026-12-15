import { modeShort, statusLabel } from "@/lib/validation";

export function StatusBadge({ status }: { status: string }) {
  return <span className={`a-badge ${status}`}>{statusLabel(status)}</span>;
}

/** Transport mode badge (SEA_FCL, SEA_LCL, AIR, ROAD) */
export function ServiceBadge({ service }: { service: string }) {
  return <span className="a-badge service">{modeShort(service)}</span>;
}

export const ModeBadge = ServiceBadge;
