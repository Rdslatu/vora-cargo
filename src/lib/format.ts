export function formatDate(d?: Date | string | null, opts: Intl.DateTimeFormatOptions = {}) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...opts,
  }).format(date);
}

export function formatDateTime(d?: Date | string | null) {
  return formatDate(d, { hour: "numeric", minute: "2-digit" });
}

export function formatNumber(n?: number | null) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat("en-US").format(n);
}

export function timeAgo(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(date);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning!";
  if (h < 18) return "Good afternoon!";
  return "Good evening!";
}

/** Time zone used to display tracking times (set NEXT_PUBLIC_TIMEZONE in .env). */
export const DISPLAY_TZ = process.env.NEXT_PUBLIC_TIMEZONE || "Asia/Dili";

export function formatInTz(d: Date | string, opts: Intl.DateTimeFormatOptions) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-US", { timeZone: DISPLAY_TZ, ...opts }).format(date);
}

/** "(UTC -05:00)" for the display time zone at the given instant. */
export function utcOffsetLabel(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const part = new Intl.DateTimeFormat("en-US", { timeZone: DISPLAY_TZ, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  const off = (part ?? "GMT+00:00").replace("GMT", "").trim() || "+00:00";
  return `(UTC ${off})`;
}

/** "Wednesday, September 2, 2026 at 9:47 AM (UTC -05:00)" */
export function formatTrackingDateTime(d: Date | string) {
  return `${formatInTz(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${formatInTz(d, { hour: "numeric", minute: "2-digit" })} ${utcOffsetLabel(d)}`;
}

/** "9:47 AM (UTC -05:00)" */
export function formatTrackingTime(d: Date | string) {
  return `${formatInTz(d, { hour: "numeric", minute: "2-digit" })} ${utcOffsetLabel(d)}`;
}

/** "September 2, 2026" */
export function formatTrackingDay(d: Date | string) {
  return formatInTz(d, { month: "long", day: "numeric", year: "numeric" });
}

/** "Wednesday" */
export function formatWeekday(d: Date | string) {
  return formatInTz(d, { weekday: "long" });
}

/** "Aug 14, 2026 – Aug 21, 2026" or a single date */
export function formatDateRange(a?: Date | null, b?: Date | null) {
  if (!a && !b) return "—";
  const fa = a ? formatDate(a, { timeZone: "UTC" }) : null;
  const fb = b ? formatDate(b, { timeZone: "UTC" }) : null;
  if (fa && fb && fa !== fb) return `${fa} – ${fb}`;
  return fa ?? fb ?? "—";
}

/** Minutes east of UTC for DISPLAY_TZ at the given instant (e.g. -300 for UTC-05:00). */
export function tzOffsetMinutes(d: Date) {
  const label = utcOffsetLabel(d); // "(UTC -05:00)"
  const m = /([+-])(\d{2}):(\d{2})/.exec(label);
  if (!m) return 0;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3]));
}

/**
 * Parses a <input type="datetime-local"> value ("2026-10-22T17:12") as wall-clock time in
 * DISPLAY_TZ and returns the real instant — so dispatch can type local times regardless of
 * the server's time zone.
 */
export function parseLocalDateTime(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return new Date(value);
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const offset = tzOffsetMinutes(new Date(asUtc));
  return new Date(asUtc - offset * 60_000);
}

/** "USD 1,250.00" — accepts Prisma Decimal, number or string. */
export function formatMoney(amount: unknown, currency = "USD") {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = typeof amount === "number" ? amount : Number(String(amount));
  if (Number.isNaN(n)) return "—";
  return `${currency} ${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
}

export function formatKg(kg?: number | null) {
  return kg ? `${formatNumber(kg)} kg` : "—";
}

export function formatCbm(v: unknown) {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(String(v));
  return Number.isNaN(n) ? "—" : `${n} m³`;
}

/** Date → "YYYY-MM-DD" for <input type="date"> */
export function toDateInput(d?: Date | null) {
  return d ? d.toISOString().slice(0, 10) : "";
}
