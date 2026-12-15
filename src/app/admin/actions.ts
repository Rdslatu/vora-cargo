"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { assertPermission } from "@/lib/current-user";
import { parseLocalDateTime } from "@/lib/format";
import { ALL_PERMISSION_KEYS, DEFAULT_ROLES, isPermissionKey, type PermissionKey } from "@/lib/permissions";
import { generateTrackingNumber, isShipmentStatus, makeInvoiceNumber, shipmentStatus, type ShipmentStatusValue } from "@/lib/tracking";
import { deleteUpload, isDocumentType } from "@/lib/documents";

export type ActionState = { error?: string; ok?: string } | undefined;

function firstIssue(err: z.ZodError) {
  return err.issues[0]?.message ?? "Invalid input.";
}

const optionalStr = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const optionalInt = (max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? undefined : Number(v)), z.number().int().min(0).max(max).optional());
const optionalNum = (max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? undefined : Number(v)), z.number().min(0).max(max).optional());
const optionalDate = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker.").optional(),
);
const optionalDateTime = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Use the date-time picker.").optional(),
);
const dateOnly = (v?: string) => (v ? new Date(`${v}T00:00:00Z`) : null);
const toDate = (v?: string) => (v ? parseLocalDateTime(v) : null);
const MODES = ["SEA_FCL", "SEA_LCL", "AIR", "ROAD"] as const;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

async function bootstrapFirstAdmin() {
  const count = await prisma.user.count();
  if (count > 0) return;
  const envUser = process.env.ADMIN_USER || "admin";
  const envPass = process.env.ADMIN_PASSWORD;
  if (!envPass) return;

  await prisma.$transaction(async (tx) => {
    for (const r of DEFAULT_ROLES) {
      await tx.role.upsert({
        where: { name: r.name },
        update: {},
        create: { name: r.name, description: r.description, permissions: r.permissions, isSystem: r.isSystem },
      });
    }
    const admin = await tx.role.findUniqueOrThrow({ where: { name: "Administrator" } });
    const email = envUser.includes("@") ? envUser.toLowerCase() : `${envUser.toLowerCase()}@voracargo.local`;
    await tx.user.create({ data: { name: "Administrator", email, passwordHash: await bcrypt.hash(envPass, 10), roleId: admin.id, active: true } });
  });
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const login = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");
  if (!login || !password) return { error: "Enter your email and password." };

  try {
    await bootstrapFirstAdmin();
  } catch (err) {
    console.error("bootstrap failed", err);
    return { error: "Database isn't ready yet — run `npx prisma db push` and try again." };
  }

  const user = await prisma.user.findFirst({ where: login.includes("@") ? { email: login } : { email: `${login}@voracargo.local` }, include: { role: true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { error: "Incorrect email or password." };
  if (!user.active) return { error: "This account has been deactivated." };

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  (await cookies()).set(SESSION_COOKIE, await createSessionToken({ id: user.id, email: user.email }), sessionCookieOptions);
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Quotes
// ---------------------------------------------------------------------------

const quoteStatusValues = ["NEW", "REVIEWING", "QUOTED", "BOOKED", "CLOSED"] as const;

export async function updateQuoteAction(id: number, formData: FormData) {
  await assertPermission("quotes.manage");
  const status = formData.get("status");
  const adminNotes = formData.get("adminNotes");
  const data: Prisma.QuoteRequestUpdateInput = {};
  if (typeof status === "string" && (quoteStatusValues as readonly string[]).includes(status)) data.status = status as (typeof quoteStatusValues)[number];
  if (typeof adminNotes === "string") data.adminNotes = adminNotes.trim().slice(0, 5000) || null;
  await prisma.quoteRequest.update({ where: { id }, data });
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  redirect(`/admin/quotes/${id}?saved=1`);
}

const priceSchema = z.object({
  priceFreight: optionalNum(10_000_000),
  priceCustoms: optionalNum(10_000_000),
  priceDelivery: optionalNum(10_000_000),
  currency: z.string().trim().length(3).default("USD"),
  validUntil: optionalDate,
  nextDeparture: optionalStr(160),
  quoteNote: z.string().trim().max(5000).optional().or(z.literal("")),
});

/** Enter / update the price and mark the quote as QUOTED so the customer can book it. */
export async function priceQuoteAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("quotes.manage");
  const parsed = priceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const total = (d.priceFreight ?? 0) + (d.priceCustoms ?? 0) + (d.priceDelivery ?? 0);
  if (total <= 0) return { error: "Enter at least a freight price." };

  await prisma.quoteRequest.update({
    where: { id },
    data: {
      priceFreight: d.priceFreight ?? null,
      priceCustoms: d.priceCustoms ?? null,
      priceDelivery: d.priceDelivery ?? null,
      priceTotal: total,
      currency: d.currency.toUpperCase(),
      validUntil: dateOnly(d.validUntil),
      nextDeparture: d.nextDeparture || null,
      quoteNote: d.quoteNote || null,
      status: "QUOTED",
    },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  return { ok: `Price sent — total ${d.currency.toUpperCase()} ${total.toFixed(2)}. The customer can now book it in My Vora Cargo.` };
}

export async function deleteQuoteAction(id: number) {
  await assertPermission("quotes.manage");
  await prisma.quoteRequest.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  redirect("/admin/quotes?deleted=1");
}

// ---------------------------------------------------------------------------
// Shipments
// ---------------------------------------------------------------------------

const shipmentSchema = z.object({
  mode: z.enum(MODES),
  quoteId: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().positive().optional()),
  customerId: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().positive().optional()),
  shipperName: z.string().trim().min(1, "Enter the shipper / company.").max(160),
  contactName: optionalStr(120),
  contactEmail: z.string().trim().email("Enter a valid email.").max(254).optional().or(z.literal("")),
  contactPhone: optionalStr(40),
  origin: z.string().trim().min(2, "Enter the origin.").max(180),
  destination: z.string().trim().min(2, "Enter the destination.").max(180),
  receiverName: optionalStr(160),
  description: optionalStr(180),
  pieces: optionalInt(100_000),
  weightKg: optionalInt(10_000_000),
  volumeCbm: optionalNum(100_000),
  containerNumber: optionalStr(20),
  containerSize: optionalStr(20),
  billOfLading: optionalStr(60),
  reference: optionalStr(80),
  shipDate: optionalDate,
  estimatedDelivery: optionalDate,
  estimatedDeliveryEnd: optionalDate,
});

async function shipmentData(d: z.infer<typeof shipmentSchema>) {
  const email = d.contactEmail ? d.contactEmail.toLowerCase() : null;
  // Auto-link to a customer account with the same email when none chosen.
  const customerId = d.customerId ?? (email ? (await prisma.customer.findUnique({ where: { email }, select: { id: true } }))?.id : undefined) ?? null;
  return {
    mode: d.mode,
    quoteId: d.quoteId ?? null,
    customerId,
    shipperName: d.shipperName,
    contactName: d.contactName || null,
    contactEmail: email,
    contactPhone: d.contactPhone || null,
    origin: d.origin,
    destination: d.destination,
    receiverName: d.receiverName || null,
    description: d.description || null,
    pieces: d.pieces ?? null,
    weightKg: d.weightKg ?? null,
    volumeCbm: d.volumeCbm ?? null,
    containerNumber: d.containerNumber || null,
    containerSize: d.containerSize || null,
    billOfLading: d.billOfLading || null,
    reference: d.reference || null,
    shipDate: dateOnly(d.shipDate),
    estimatedDelivery: dateOnly(d.estimatedDelivery),
    estimatedDeliveryEnd: dateOnly(d.estimatedDeliveryEnd),
  };
}

export async function createShipmentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");
  const parsed = shipmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const data = await shipmentData(parsed.data);

  let shipment: { id: number } | null = null;
  for (let attempt = 0; attempt < 5 && !shipment; attempt++) {
    try {
      shipment = await prisma.shipment.create({
        data: {
          trackingNumber: generateTrackingNumber(),
          status: "BOOKED",
          ...data,
          events: { create: { status: "BOOKED", description: "Booking confirmed", location: "Vora Cargo, Dili" } },
          documents: {
            create: [
              { type: "COMMERCIAL_INVOICE", title: "Commercial invoice", status: "REQUESTED" },
              { type: "PACKING_LIST", title: "Packing list", status: "REQUESTED" },
            ],
          },
        },
        select: { id: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      throw err;
    }
  }
  if (!shipment) return { error: "Couldn't generate a unique tracking number. Please try again." };

  if (parsed.data.quoteId) {
    await prisma.quoteRequest.update({ where: { id: parsed.data.quoteId }, data: { status: "BOOKED" } }).catch(() => undefined);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  redirect(`/admin/shipments/${shipment.id}?created=1`);
}

export async function updateShipmentAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");
  const parsed = shipmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const s = await prisma.shipment.update({ where: { id }, data: await shipmentData(parsed.data) });
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  revalidatePath(`/track/${s.trackingNumber}`);
  return { ok: "Shipment details saved." };
}

const eventSchema = z.object({
  status: z.string().refine(isShipmentStatus, "Choose a status."),
  description: z.string().trim().min(2, "Enter what happened.").max(255),
  location: optionalStr(160),
  occurredAt: optionalDateTime,
  signedBy: optionalStr(120),
});

export async function addTrackingEventAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");
  const parsed = eventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const status = d.status as ShipmentStatusValue;
  const occurredAt = d.occurredAt ? parseLocalDateTime(d.occurredAt) : new Date();

  const shipment = await prisma.shipment.findUnique({ where: { id }, select: { trackingNumber: true } });
  if (!shipment) return { error: "Shipment not found." };

  await prisma.$transaction([
    prisma.trackingEvent.create({ data: { shipmentId: id, status, description: d.description, location: d.location || null, occurredAt } }),
    prisma.shipment.update({
      where: { id },
      data: { status, ...(status === "DELIVERED" ? { deliveredAt: occurredAt, signedBy: d.signedBy || null } : {}) },
    }),
  ]);
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  revalidatePath(`/track/${shipment.trackingNumber}`);
  return { ok: `Tracking updated — ${shipmentStatus(status).label}.` };
}

export async function deleteTrackingEventAction(shipmentId: number, eventId: number) {
  await assertPermission("shipments.manage");
  await prisma.trackingEvent.delete({ where: { id: eventId } });
  const latest = await prisma.trackingEvent.findFirst({ where: { shipmentId }, orderBy: { occurredAt: "desc" } });
  const s = await prisma.shipment.update({
    where: { id: shipmentId },
    data: { status: latest?.status ?? "BOOKED", ...(latest?.status !== "DELIVERED" ? { deliveredAt: null, signedBy: null } : {}) },
  });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath(`/track/${s.trackingNumber}`);
  redirect(`/admin/shipments/${shipmentId}`);
}

export async function deleteShipmentAction(id: number) {
  await assertPermission("shipments.manage");
  const docs = await prisma.document.findMany({ where: { shipmentId: id }, select: { storedName: true } });
  await prisma.shipment.delete({ where: { id } });
  for (const d of docs) await deleteUpload(d.storedName);
  revalidatePath("/admin", "layout");
  redirect("/admin/shipments?deleted=1");
}

// Route legs
const legSchema = z.object({
  carrierRef: optionalStr(80),
  departurePoint: z.string().trim().min(2, "Enter the point of departure.").max(160),
  arrivalPoint: z.string().trim().min(2, "Enter the point of arrival.").max(160),
  estimatedDeparture: optionalDateTime,
  estimatedArrival: optionalDateTime,
  actualDeparture: optionalDateTime,
  actualArrival: optionalDateTime,
});

export async function addLegAction(shipmentId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");
  const parsed = legSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, select: { trackingNumber: true } });
  if (!shipment) return { error: "Shipment not found." };
  const last = await prisma.shipmentLeg.findFirst({ where: { shipmentId }, orderBy: { sequence: "desc" } });
  await prisma.shipmentLeg.create({
    data: {
      shipmentId,
      sequence: (last?.sequence ?? 0) + 1,
      carrierRef: d.carrierRef || null,
      departurePoint: d.departurePoint,
      arrivalPoint: d.arrivalPoint,
      estimatedDeparture: toDate(d.estimatedDeparture),
      estimatedArrival: toDate(d.estimatedArrival),
      actualDeparture: toDate(d.actualDeparture),
      actualArrival: toDate(d.actualArrival),
    },
  });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath(`/track/${shipment.trackingNumber}`);
  return { ok: "Route leg added." };
}

export async function deleteLegAction(shipmentId: number, legId: number) {
  await assertPermission("shipments.manage");
  await prisma.shipmentLeg.delete({ where: { id: legId } });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  redirect(`/admin/shipments/${shipmentId}`);
}

// Documents (staff side)
const docRequestSchema = z.object({
  type: z.string().refine(isDocumentType, "Choose a document type."),
  title: z.string().trim().min(2, "Enter a title.").max(160),
  neededBy: optionalDate,
  note: optionalStr(255),
});

export async function requestDocumentAction(shipmentId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");
  const parsed = docRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  await prisma.document.create({
    data: { shipmentId, type: d.type as never, title: d.title, status: "REQUESTED", neededBy: dateOnly(d.neededBy), note: d.note || null },
  });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath("/account", "layout");
  return { ok: "Document requested — the customer sees it under Action needed." };
}

export async function setDocumentStatusAction(shipmentId: number, documentId: number, status: "APPROVED" | "REJECTED" | "REQUESTED", note?: string) {
  await assertPermission("shipments.manage");
  await prisma.document.update({ where: { id: documentId }, data: { status, ...(note !== undefined ? { note: note || null } : {}) } });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath("/account", "layout");
  redirect(`/admin/shipments/${shipmentId}#documents`);
}

export async function deleteDocumentAction(shipmentId: number, documentId: number) {
  await assertPermission("shipments.manage");
  const doc = await prisma.document.delete({ where: { id: documentId } });
  await deleteUpload(doc.storedName);
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath("/account", "layout");
  redirect(`/admin/shipments/${shipmentId}#documents`);
}

// ---------------------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------------------

const invoiceSchema = z.object({
  currency: z.string().trim().length(3).default("USD"),
  dueDate: optionalDate,
  note: optionalStr(255),
  label1: optionalStr(120),
  amount1: optionalNum(10_000_000),
  label2: optionalStr(120),
  amount2: optionalNum(10_000_000),
  label3: optionalStr(120),
  amount3: optionalNum(10_000_000),
  label4: optionalStr(120),
  amount4: optionalNum(10_000_000),
});

export async function createInvoiceAction(shipmentId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("billing");
  const parsed = invoiceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const lines = [
    [d.label1, d.amount1],
    [d.label2, d.amount2],
    [d.label3, d.amount3],
    [d.label4, d.amount4],
  ]
    .filter(([l, a]) => l && typeof a === "number" && a > 0)
    .map(([l, a]) => ({ label: l as string, amount: a as number }));
  if (lines.length === 0) return { error: "Add at least one line with an amount." };
  const total = lines.reduce((s, l) => s + l.amount, 0);

  const year = new Date().getFullYear();
  const seq = (await prisma.invoice.count({ where: { number: { startsWith: `INV-${year}-` } } })) + 1;
  let number = makeInvoiceNumber(seq);
  // extremely unlikely clash guard
  while (await prisma.invoice.findUnique({ where: { number } })) number = makeInvoiceNumber(Number(number.slice(-4)) + 1);

  await prisma.invoice.create({
    data: { shipmentId, number, status: "ISSUED", currency: d.currency.toUpperCase(), lines, total, dueDate: dateOnly(d.dueDate), note: d.note || null },
  });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath("/admin/invoices");
  revalidatePath("/account", "layout");
  return { ok: `Invoice ${number} issued — the customer can see and pay it in My Vora Cargo.` };
}

export async function setInvoiceStatusAction(invoiceId: number, status: "ISSUED" | "PAID" | "CANCELLED", back: string) {
  await assertPermission("billing");
  await prisma.invoice.update({ where: { id: invoiceId }, data: { status, paidAt: status === "PAID" ? new Date() : null } });
  revalidatePath("/admin", "layout");
  revalidatePath("/account", "layout");
  redirect(back);
}

// ---------------------------------------------------------------------------
// Customers (staff)
// ---------------------------------------------------------------------------

export async function setCustomerFlagsAction(customerId: number, verified: boolean, active: boolean) {
  await assertPermission("customers");
  await prisma.customer.update({ where: { id: customerId }, data: { verified, active } });
  revalidatePath("/admin/customers");
  revalidatePath("/account", "layout");
  redirect(`/admin/customers/${customerId}`);
}

export async function resetCustomerPasswordAction(customerId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("customers");
  const pw = String(formData.get("password") ?? "");
  if (pw.length < 8) return { error: "Password must be at least 8 characters." };
  await prisma.customer.update({ where: { id: customerId }, data: { passwordHash: await bcrypt.hash(pw, 10) } });
  return { ok: "Password reset. Share it with the customer securely." };
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export async function setMessageHandledAction(id: number, handled: boolean) {
  await assertPermission("messages");
  await prisma.contactMessage.update({ where: { id }, data: { handled } });
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
}

// ---------------------------------------------------------------------------
// Schedules (routes)
// ---------------------------------------------------------------------------

const routeSchema = z.object({
  mode: z.enum(MODES),
  from: z.string().trim().min(2).max(80),
  to: z.string().trim().min(2).max(80),
  service: z.string().trim().min(2).max(80),
  departs: z.string().trim().min(2).max(80),
  cutoff: optionalStr(80),
  transit: z.string().trim().min(1).max(40),
  sortOrder: optionalInt(10_000),
  active: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()).default(false),
});

export async function saveRouteAction(id: number | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("schedules");
  const parsed = routeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const data = { mode: d.mode, from: d.from, to: d.to, service: d.service, departs: d.departs, cutoff: d.cutoff || null, transit: d.transit, sortOrder: d.sortOrder ?? 0, active: d.active };
  if (id) await prisma.route.update({ where: { id }, data });
  else await prisma.route.create({ data });
  revalidatePath("/admin/schedules");
  revalidatePath("/schedules");
  revalidatePath("/");
  return { ok: id ? "Route saved." : "Route added." };
}

export async function deleteRouteAction(id: number) {
  await assertPermission("schedules");
  await prisma.route.delete({ where: { id } });
  revalidatePath("/admin/schedules");
  revalidatePath("/schedules");
  redirect("/admin/schedules");
}

// ---------------------------------------------------------------------------
// Content (articles)
// ---------------------------------------------------------------------------

const articleSchema = z.object({
  type: z.enum(["NEWS", "SERVICE_UPDATE", "GUIDE"]),
  title: z.string().trim().min(3, "Enter a title.").max(200),
  slug: z.string().trim().max(120).optional().or(z.literal("")),
  excerpt: z.string().trim().min(10, "Write a one-line summary.").max(300),
  body: z.string().trim().min(10, "Write the article.").max(50_000),
  image: optionalStr(120),
  publishedAt: optionalDate,
  published: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()).default(false),
  pinned: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()).default(false),
});

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export async function saveArticleAction(id: number | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("content");
  const parsed = articleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  let slug = slugify(d.slug || d.title) || `article-${Date.now()}`;
  const clash = await prisma.article.findUnique({ where: { slug } });
  if (clash && clash.id !== id) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const data = {
    type: d.type,
    title: d.title,
    slug,
    excerpt: d.excerpt,
    body: d.body,
    image: d.image || null,
    published: d.published,
    pinned: d.type === "SERVICE_UPDATE" ? d.pinned : false,
    publishedAt: d.publishedAt ? new Date(`${d.publishedAt}T09:00:00Z`) : undefined,
  };
  if (data.pinned) await prisma.article.updateMany({ where: { pinned: true, ...(id ? { id: { not: id } } : {}) }, data: { pinned: false } });
  const a = id ? await prisma.article.update({ where: { id }, data }) : await prisma.article.create({ data: { ...data, publishedAt: data.publishedAt ?? new Date() } });

  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/content/${a.id}?created=1`);
  return { ok: "Article saved." };
}

export async function deleteArticleAction(id: number) {
  await assertPermission("content");
  await prisma.article.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/admin/content?deleted=1");
}

// ---------------------------------------------------------------------------
// Admin users
// ---------------------------------------------------------------------------

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  email: z.string().trim().email("Enter a valid email.").max(254).transform((e) => e.toLowerCase()),
  roleId: z.coerce.number().int().positive("Choose a role."),
  active: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});
const passwordSchema = z.string().min(8, "Password must be at least 8 characters.").max(200);

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("users");
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const pw = passwordSchema.safeParse(formData.get("password"));
  if (!pw.success) return { error: firstIssue(pw.error) };
  if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) return { error: "A user with that email already exists." };
  await prisma.user.create({ data: { ...parsed.data, passwordHash: await bcrypt.hash(pw.data, 10) } });
  revalidatePath("/admin/settings/users");
  redirect("/admin/settings/users?created=1");
}

export async function updateUserAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertPermission("users");
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return { error: "User not found." };
  if (id === me.id && !parsed.data.active) return { error: "You can't deactivate your own account." };
  if (id === me.id && parsed.data.roleId !== me.roleId) return { error: "You can't change your own role. Ask another administrator." };
  const clash = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (clash && clash.id !== id) return { error: "Another user already has that email." };
  const newPassword = String(formData.get("password") ?? "");
  let passwordHash: string | undefined;
  if (newPassword) {
    const pw = passwordSchema.safeParse(newPassword);
    if (!pw.success) return { error: firstIssue(pw.error) };
    passwordHash = await bcrypt.hash(pw.data, 10);
  }
  await prisma.user.update({ where: { id }, data: { ...parsed.data, ...(passwordHash ? { passwordHash } : {}) } });
  revalidatePath("/admin/settings/users");
  return { ok: newPassword ? "User updated and password reset." : "User updated." };
}

export async function deleteUserAction(id: number) {
  const me = await assertPermission("users");
  if (id === me.id) redirect(`/admin/settings/users/${id}?error=self`);
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin/settings/users");
  redirect("/admin/settings/users?deleted=1");
}

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

const roleSchema = z.object({
  name: z.string().trim().min(2, "Enter a role name.").max(60),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

function readPermissions(formData: FormData): PermissionKey[] {
  const keys = formData.getAll("permissions").map(String).filter(isPermissionKey);
  return ALL_PERMISSION_KEYS.filter((k) => keys.includes(k));
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("roles");
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const permissions = readPermissions(formData);
  if (permissions.length === 0) return { error: "Tick at least one page the role can access." };
  if (await prisma.role.findUnique({ where: { name: parsed.data.name } })) return { error: "A role with that name already exists." };
  const role = await prisma.role.create({ data: { name: parsed.data.name, description: parsed.data.description || null, permissions } });
  revalidatePath("/admin/settings/roles");
  redirect(`/admin/settings/roles/${role.id}?created=1`);
}

export async function updateRoleAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await assertPermission("roles");
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  let permissions = readPermissions(formData);
  if (permissions.length === 0) return { error: "Tick at least one page the role can access." };
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "Role not found." };
  if (role.isSystem) permissions = [...ALL_PERMISSION_KEYS];
  if (role.id === me.roleId && !permissions.includes("roles")) return { error: "You can't remove Roles access from your own role." };
  const clash = await prisma.role.findUnique({ where: { name: parsed.data.name } });
  if (clash && clash.id !== id) return { error: "Another role already has that name." };
  await prisma.role.update({ where: { id }, data: { name: parsed.data.name, description: parsed.data.description || null, permissions } });
  revalidatePath("/admin", "layout");
  return { ok: "Role saved. Changes apply to users on their next page load." };
}

export async function deleteRoleAction(id: number) {
  await assertPermission("roles");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) redirect("/admin/settings/roles");
  if (role.isSystem) redirect(`/admin/settings/roles/${id}?error=system`);
  if (role._count.users > 0) redirect(`/admin/settings/roles/${id}?error=inuse`);
  await prisma.role.delete({ where: { id } });
  revalidatePath("/admin/settings/roles");
  redirect("/admin/settings/roles?deleted=1");
}
