import { z } from "zod";

// ---------------------------------------------------------------------------
// Transport modes, extras and cargo types used by the quote form & shipments
// ---------------------------------------------------------------------------

export const MODE_OPTIONS = [
  { value: "SEA_FCL", label: "Sea, full container", short: "Sea FCL", hint: "20 or 40 ft for your cargo only", group: "Sea" },
  { value: "SEA_LCL", label: "Sea, shared container", short: "Sea LCL", hint: "Pay only for the space you use", group: "Sea" },
  { value: "AIR", label: "Air", short: "Air", hint: "Fastest for urgent goods", group: "Air" },
  { value: "ROAD", label: "Road", short: "Road", hint: "Domestic and cross-border", group: "Road" },
] as const;

export type ModeValue = (typeof MODE_OPTIONS)[number]["value"];
const modeValues = ["SEA_FCL", "SEA_LCL", "AIR", "ROAD"] as const;

export const EXTRA_OPTIONS = [
  { value: "customs", label: "Customs clearance", hint: "Declaration, duties and release at Dili port or airport" },
  { value: "pickup", label: "Pickup at origin", hint: "We collect from your supplier, factory or office" },
  { value: "delivery", label: "Door delivery", hint: "Delivered to your address anywhere in Timor-Leste" },
  { value: "warehousing", label: "Warehousing", hint: "Short-term storage and distribution in Dili" },
  { value: "insurance", label: "Cargo insurance", hint: "Cover for loss or damage in transit" },
] as const;

export type ExtraValue = (typeof EXTRA_OPTIONS)[number]["value"];

export const CARGO_TYPES = [
  "General cargo",
  "Pallets / cartons",
  "Building materials",
  "Machinery / equipment",
  "Vehicle",
  "Food / perishables",
  "Personal effects",
  "Other",
] as const;

export const CONTAINER_SIZES = ["20 ft", "40 ft", "40 ft HC"] as const;

export const STATUS_OPTIONS = [
  { value: "NEW", label: "New" },
  { value: "REVIEWING", label: "Reviewing" },
  { value: "QUOTED", label: "Quoted" },
  { value: "BOOKED", label: "Booked" },
  { value: "CLOSED", label: "Closed" },
] as const;

const statusValues = ["NEW", "REVIEWING", "QUOTED", "BOOKED", "CLOSED"] as const;
export type StatusValue = (typeof statusValues)[number];

export function modeLabel(value: string) {
  return MODE_OPTIONS.find((m) => m.value === value)?.label ?? value;
}
export function modeShort(value: string) {
  return MODE_OPTIONS.find((m) => m.value === value)?.short ?? value;
}
export function modeGroup(value: string): "Sea" | "Air" | "Road" {
  return (MODE_OPTIONS.find((m) => m.value === value)?.group ?? "Sea") as "Sea" | "Air" | "Road";
}
export function extraLabel(value: string) {
  return EXTRA_OPTIONS.find((e) => e.value === value)?.label ?? value;
}
export function statusLabel(value: string) {
  return STATUS_OPTIONS.find((s) => s.value === value)?.label ?? value;
}
export function parseExtras(value: unknown): ExtraValue[] {
  if (!Array.isArray(value)) return [];
  const known = EXTRA_OPTIONS.map((e) => e.value) as string[];
  return value.filter((v): v is ExtraValue => typeof v === "string" && known.includes(v));
}

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const optionalInt = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(0).max(max).optional(),
  );

const optionalNum = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(0).max(max).optional(),
  );

export const optionalDate = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker (YYYY-MM-DD).")
    .optional(),
);

const bool = z.preprocess((v) => v === true || v === "on" || v === "true", z.boolean());

export const quoteRequestSchema = z.object({
  mode: z.enum(modeValues),
  origin: z.string().trim().min(2, "Enter where we pick up from.").max(180),
  destination: z.string().trim().min(2, "Enter where it's going.").max(180),
  readyDate: optionalDate,
  cargoType: z.string().trim().min(1).max(80).default("General cargo"),
  commodity: z.string().trim().min(2, "Describe the goods.").max(180),
  containerSize: z.string().trim().max(20).optional().or(z.literal("")),
  pieces: optionalInt(100_000),
  weightKg: optionalInt(10_000_000),
  volumeCbm: optionalNum(100_000),
  dimensions: z.string().trim().max(120).optional().or(z.literal("")),
  hazardous: bool.default(false),
  extras: z.preprocess((v) => (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []), z.array(z.string())).default([]),
  notes: z.string().trim().max(3000).optional().or(z.literal("")),
  contactName: z.string().trim().min(2, "Enter your full name.").max(120),
  company: z.string().trim().min(1, "Enter your company or organisation.").max(160),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  phone: z.string().trim().min(6, "Enter a phone or WhatsApp number.").max(40),
  consent: z.preprocess((v) => v === true || v === "on" || v === "true", z.literal(true, { error: "Please agree so we can contact you." })),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;

export const quoteUpdateSchema = z.object({
  status: z.enum(statusValues).optional(),
  adminNotes: z.string().trim().max(5000).optional(),
});

export const contactMessageSchema = z.object({
  topic: z.enum(["shipment", "quote", "customs", "billing", "other"]),
  name: z.string().trim().min(2, "Enter your name.").max(120),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email.").max(254),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  reference: z.string().trim().max(40).optional().or(z.literal("")),
  message: z.string().trim().min(5, "Tell us a little more.").max(5000),
  website: z.string().max(0).optional().or(z.literal("")),
});

/** Human-friendly quote reference like QT-8F3K2Q */
export function makeReference(prefix = "QT") {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `${prefix}-${out}`;
}
