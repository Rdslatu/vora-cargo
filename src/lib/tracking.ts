/**
 * Tracking numbers, milestones and URLs for shipments.
 *
 * Format: "VC" + 10 digits, the last digit a Luhn check digit,
 * e.g. VC4821093756 — shown to customers as "VC 4821 0937 56".
 */

export const TRACKING_PREFIX = "VC";

/**
 * Milestones in the order shown on the public progress bar (step >= 0).
 * ON_HOLD / CANCELLED are exceptions (step -1) and don't move the bar.
 */
export const SHIPMENT_STATUSES = [
  { value: "BOOKED", label: "Booking confirmed", short: "Booked", step: 0, description: "Your booking is confirmed and the departure is reserved.", defaultEvent: "Booking confirmed", where: "Vora Cargo, Dili" },
  { value: "CARGO_RECEIVED", label: "Cargo received", short: "Cargo received", step: 1, description: "We have your cargo and documents at origin.", defaultEvent: "Cargo received at origin", where: "Origin depot" },
  { value: "DEPARTED", label: "Departed origin", short: "Departed", step: 2, description: "The vessel, flight or truck has left the origin.", defaultEvent: "Departed origin", where: "Origin port / airport" },
  { value: "ARRIVED", label: "Arrived at destination", short: "Arrived", step: 3, description: "The vessel or flight has arrived and the cargo is unloaded.", defaultEvent: "Arrived at destination", where: "Destination port / airport" },
  { value: "CUSTOMS_CLEARED", label: "Customs cleared", short: "Customs cleared", step: 4, description: "Customs has released the cargo.", defaultEvent: "Customs cleared", where: "Customs, Dili" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery", short: "Out for delivery", step: 5, description: "On the truck for final delivery.", defaultEvent: "Out for delivery", where: "Dili" },
  { value: "DELIVERED", label: "Delivered", short: "Delivered", step: 6, description: "Delivered and signed for.", defaultEvent: "Delivered", where: "Consignee" },
  { value: "ON_HOLD", label: "On hold", short: "On hold", step: -1, description: "Something needs attention — our team is on it.", defaultEvent: "Shipment on hold", where: "" },
  { value: "CANCELLED", label: "Cancelled", short: "Cancelled", step: -1, description: "This shipment was cancelled.", defaultEvent: "Shipment cancelled", where: "" },
] as const;

export type ShipmentStatusValue = (typeof SHIPMENT_STATUSES)[number]["value"];

export const PROGRESS_STEPS = SHIPMENT_STATUSES.filter((s) => s.step >= 0);

export function shipmentStatus(value: string) {
  return SHIPMENT_STATUSES.find((s) => s.value === value) ?? SHIPMENT_STATUSES[0];
}

export function isShipmentStatus(v: unknown): v is ShipmentStatusValue {
  return typeof v === "string" && SHIPMENT_STATUSES.some((s) => s.value === v);
}

/** Customer-facing short status ("In transit", "Documents needed"…) */
export function customerStatus(status: string, docsNeeded = false) {
  if (docsNeeded && status !== "DELIVERED" && status !== "CANCELLED") return "Documents needed";
  switch (status) {
    case "BOOKED":
      return "Booked";
    case "CARGO_RECEIVED":
    case "DEPARTED":
    case "ARRIVED":
      return "In transit";
    case "CUSTOMS_CLEARED":
      return "Cleared";
    case "OUT_FOR_DELIVERY":
      return "Out for delivery";
    case "DELIVERED":
      return "Delivered";
    case "ON_HOLD":
      return "On hold";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
}

function luhnCheckDigit(digits: string) {
  let sum = 0;
  let double = true;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return String((10 - (sum % 10)) % 10);
}

export function generateTrackingNumber() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  let payload = "";
  for (const b of bytes) payload += String(b % 10);
  if (payload[0] === "0") payload = "1" + payload.slice(1);
  return `${TRACKING_PREFIX}${payload}${luhnCheckDigit(payload)}`;
}

export function normalizeTrackingNumber(input: string) {
  const cleaned = input.replace(/[^0-9a-z]/gi, "").toUpperCase();
  return /^\d{10}$/.test(cleaned) ? `${TRACKING_PREFIX}${cleaned}` : cleaned;
}

export function isValidTrackingNumber(value: string) {
  const m = /^VC(\d{9})(\d)$/.exec(value);
  return !!m && luhnCheckDigit(m[1]) === m[2];
}

export function formatTrackingNumber(value: string) {
  const m = /^([A-Z]+)(\d{4})(\d{4})(\d{2})$/.exec(value);
  return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : value;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function trackingUrl(trackingNumber: string) {
  return `${siteUrl()}/track/${trackingNumber}`;
}

/** Invoice numbers: INV-2026-0001 */
export function makeInvoiceNumber(seq: number, date = new Date()) {
  return `INV-${date.getFullYear()}-${String(seq).padStart(4, "0")}`;
}
