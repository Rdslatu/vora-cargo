/**
 * Tracking numbers, statuses and URLs for shipments.
 *
 * Format: "VC" + 10 digits, the last digit a Luhn check digit (like courier waybills),
 * e.g. VC4821093755 — shown to customers as "VC 4821 0937 55".
 */

export const TRACKING_PREFIX = "VC";

export const SHIPMENT_STATUSES = [
  { value: "CREATED", label: "Shipment created", short: "Created", step: 0, description: "Booking confirmed. Waiting for pickup.", defaultEvent: "Shipment information received" },
  { value: "PICKED_UP", label: "Picked up", short: "Picked up", step: 1, description: "Collected from the shipper.", defaultEvent: "Shipment picked up" },
  { value: "IN_TRANSIT", label: "In transit", short: "In transit", step: 2, description: "Moving through the Vora network.", defaultEvent: "Departed facility" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery", short: "Out for delivery", step: 3, description: "On the vehicle for final delivery.", defaultEvent: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered", short: "Delivered", step: 4, description: "Delivered and signed for.", defaultEvent: "Delivered" },
  { value: "ON_HOLD", label: "On hold", short: "On hold", step: -1, description: "Delayed — our team is working on it.", defaultEvent: "Shipment on hold" },
  { value: "CANCELLED", label: "Cancelled", short: "Cancelled", step: -1, description: "This shipment was cancelled.", defaultEvent: "Shipment cancelled" },
] as const;

export type ShipmentStatusValue = (typeof SHIPMENT_STATUSES)[number]["value"];

export const PROGRESS_STEPS = SHIPMENT_STATUSES.filter((s) => s.step >= 0);

export function shipmentStatus(value: string) {
  return SHIPMENT_STATUSES.find((s) => s.value === value) ?? SHIPMENT_STATUSES[0];
}

export function isShipmentStatus(v: unknown): v is ShipmentStatusValue {
  return typeof v === "string" && SHIPMENT_STATUSES.some((s) => s.value === v);
}

function luhnCheckDigit(digits: string) {
  let sum = 0;
  let double = true; // start doubling from the rightmost of the payload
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

/** Generates a new tracking number: VC + 9 random digits + Luhn check digit. */
export function generateTrackingNumber() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  let payload = "";
  for (const b of bytes) payload += String(b % 10);
  if (payload[0] === "0") payload = "1" + payload.slice(1);
  return `${TRACKING_PREFIX}${payload}${luhnCheckDigit(payload)}`;
}

/** Strips spaces/dashes and upper-cases: "vc 4821-0937 55" → "VC4821093755". */
export function normalizeTrackingNumber(input: string) {
  const cleaned = input.replace(/[^0-9a-z]/gi, "").toUpperCase();
  // Allow typing just the digits.
  return /^\d{10}$/.test(cleaned) ? `${TRACKING_PREFIX}${cleaned}` : cleaned;
}

/** Syntactically valid (prefix + 10 digits + good check digit). */
export function isValidTrackingNumber(value: string) {
  const m = /^VC(\d{9})(\d)$/.exec(value);
  return !!m && luhnCheckDigit(m[1]) === m[2];
}

/** "VC4821093755" → "VC 4821 0937 55" */
export function formatTrackingNumber(value: string) {
  const m = /^([A-Z]+)(\d{4})(\d{4})(\d{2})$/.exec(value);
  return m ? `${m[1]} ${m[2]} ${m[3]} ${m[4]}` : value;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Absolute public tracking URL to share with the customer. */
export function trackingUrl(trackingNumber: string) {
  return `${siteUrl()}/track/${trackingNumber}`;
}
