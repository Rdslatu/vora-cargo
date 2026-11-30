import { z } from "zod";

export const SERVICE_OPTIONS = [
  { value: "FTL", label: "Full truckload", hint: "Dedicated trailer" },
  { value: "LTL", label: "LTL freight", hint: "Smaller shipments" },
  { value: "REEFER", label: "Refrigerated", hint: "Temperature-sensitive" },
  { value: "UNSURE", label: "Help me choose", hint: "Let's discuss your load" },
] as const;

export const STATUS_OPTIONS = [
  { value: "NEW", label: "New" },
  { value: "REVIEWING", label: "Reviewing" },
  { value: "QUOTED", label: "Quoted" },
  { value: "BOOKED", label: "Booked" },
  { value: "CLOSED", label: "Closed" },
] as const;

const serviceValues = ["FTL", "LTL", "REEFER", "UNSURE"] as const;
const statusValues = ["NEW", "REVIEWING", "QUOTED", "BOOKED", "CLOSED"] as const;

const optionalInt = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(1).max(max).optional(),
  );

const optionalDate = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker (YYYY-MM-DD).")
    .optional(),
);

export const quoteRequestSchema = z.object({
  service: z.enum(serviceValues),
  origin: z.string().trim().min(2, "Enter a pickup location.").max(180),
  destination: z.string().trim().min(2, "Enter a delivery location.").max(180),
  pickupDate: optionalDate,
  commodity: z.string().trim().min(2, "Tell us what you are shipping.").max(180),
  weightLbs: optionalInt(1_000_000),
  palletCount: optionalInt(10_000),
  notes: z.string().trim().max(3000).optional().or(z.literal("")),
  contactName: z.string().trim().min(2, "Enter your full name.").max(120),
  company: z.string().trim().min(1, "Enter your company name.").max(160),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(40),
  consent: z.preprocess(
    (v) => v === true || v === "on" || v === "true",
    z.literal(true, { error: "Please agree so we can contact you." }),
  ),
  // Honeypot — must stay empty.
  website: z.string().max(0).optional().or(z.literal("")),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;

export const quoteUpdateSchema = z.object({
  status: z.enum(statusValues).optional(),
  adminNotes: z.string().trim().max(5000).optional(),
});

export type ServiceValue = (typeof serviceValues)[number];
export type StatusValue = (typeof statusValues)[number];

export function serviceLabel(value: string) {
  return SERVICE_OPTIONS.find((s) => s.value === value)?.label ?? value;
}

export function statusLabel(value: string) {
  return STATUS_OPTIONS.find((s) => s.value === value)?.label ?? value;
}

/** Human-friendly reference like VC-8F3K2Q */
export function makeReference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `VC-${out}`;
}
