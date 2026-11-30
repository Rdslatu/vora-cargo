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
import { quoteUpdateSchema } from "@/lib/validation";
import { ALL_PERMISSION_KEYS, DEFAULT_ROLES, isPermissionKey, type PermissionKey } from "@/lib/permissions";
import { generateTrackingNumber, isShipmentStatus, shipmentStatus, type ShipmentStatusValue } from "@/lib/tracking";
import { parseLocalDateTime } from "@/lib/format";

export type ActionState = { error?: string; ok?: string } | undefined;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/**
 * First run: if the users table is empty, create the default roles and an
 * Administrator account from ADMIN_USER / ADMIN_PASSWORD in .env.
 */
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
    await tx.user.create({
      data: {
        name: "Administrator",
        email,
        passwordHash: await bcrypt.hash(envPass, 10),
        roleId: admin.id,
        active: true,
      },
    });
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

  // Accept either the email or the ADMIN_USER short name for the bootstrap account.
  const user = await prisma.user.findFirst({
    where: login.includes("@") ? { email: login } : { email: `${login}@voracargo.local` },
    include: { role: true },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Incorrect email or password." };
  }
  if (!user.active) return { error: "This account has been deactivated." };

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const token = await createSessionToken({ id: user.id, email: user.email });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);

  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Quotes
// ---------------------------------------------------------------------------

export async function updateQuoteAction(id: number, formData: FormData) {
  await assertPermission("quotes.manage");

  const parsed = quoteUpdateSchema.safeParse({
    status: formData.get("status") ?? undefined,
    adminNotes: formData.get("adminNotes") ?? undefined,
  });
  if (!parsed.success) redirect(`/admin/quotes/${id}?error=1`);

  await prisma.quoteRequest.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.adminNotes !== undefined ? { adminNotes: parsed.data.adminNotes || null } : {}),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${id}`);
  redirect(`/admin/quotes/${id}?saved=1`);
}

export async function deleteQuoteAction(id: number) {
  await assertPermission("quotes.manage");
  await prisma.quoteRequest.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/admin/quotes");
  redirect("/admin/quotes?deleted=1");
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  email: z.string().trim().email("Enter a valid email.").max(254).transform((e) => e.toLowerCase()),
  roleId: z.coerce.number().int().positive("Choose a role."),
  active: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});

const passwordSchema = z.string().min(8, "Password must be at least 8 characters.").max(200);

function firstIssue(err: z.ZodError) {
  return err.issues[0]?.message ?? "Invalid input.";
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("users");

  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const pw = passwordSchema.safeParse(formData.get("password"));
  if (!pw.success) return { error: firstIssue(pw.error) };

  if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) {
    return { error: "A user with that email already exists." };
  }

  await prisma.user.create({
    data: { ...parsed.data, passwordHash: await bcrypt.hash(pw.data, 10) },
  });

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
  if (id === me.id && parsed.data.roleId !== me.roleId) {
    return { error: "You can't change your own role. Ask another administrator." };
  }

  const clash = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (clash && clash.id !== id) return { error: "Another user already has that email." };

  const newPassword = String(formData.get("password") ?? "");
  let passwordHash: string | undefined;
  if (newPassword) {
    const pw = passwordSchema.safeParse(newPassword);
    if (!pw.success) return { error: firstIssue(pw.error) };
    passwordHash = await bcrypt.hash(pw.data, 10);
  }

  await prisma.user.update({
    where: { id },
    data: { ...parsed.data, ...(passwordHash ? { passwordHash } : {}) },
  });

  revalidatePath("/admin/settings/users");
  revalidatePath(`/admin/settings/users/${id}`);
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
  // Keep the canonical order from the registry.
  return ALL_PERMISSION_KEYS.filter((k) => keys.includes(k));
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("roles");

  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const permissions = readPermissions(formData);
  if (permissions.length === 0) return { error: "Tick at least one page the role can access." };

  if (await prisma.role.findUnique({ where: { name: parsed.data.name } })) {
    return { error: "A role with that name already exists." };
  }

  const role = await prisma.role.create({
    data: { name: parsed.data.name, description: parsed.data.description || null, permissions },
  });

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

  // The system Administrator role always keeps full access so nobody locks themselves out.
  if (role.isSystem) permissions = [...ALL_PERMISSION_KEYS];

  // Don't let someone remove "roles" from their own role (they'd lose the ability to undo it).
  if (role.id === me.roleId && !permissions.includes("roles")) {
    return { error: "You can't remove Roles access from your own role." };
  }

  const clash = await prisma.role.findUnique({ where: { name: parsed.data.name } });
  if (clash && clash.id !== id) return { error: "Another role already has that name." };

  await prisma.role.update({
    where: { id },
    data: { name: parsed.data.name, description: parsed.data.description || null, permissions },
  });

  revalidatePath("/admin/settings/roles");
  revalidatePath(`/admin/settings/roles/${id}`);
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

// ---------------------------------------------------------------------------
// Shipments & tracking
// ---------------------------------------------------------------------------

const optionalStr = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const optionalIntField = (max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? undefined : Number(v)), z.number().int().min(0).max(max).optional());
const optionalDateField = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker.").optional(),
);

const shipmentSchema = z.object({
  service: z.enum(["FTL", "LTL", "REEFER", "UNSURE"]),
  quoteId: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().positive().optional()),
  shipperName: z.string().trim().min(1, "Enter the shipper / company.").max(160),
  contactName: optionalStr(120),
  contactEmail: z.string().trim().email("Enter a valid email.").max(254).optional().or(z.literal("")),
  contactPhone: optionalStr(40),
  origin: z.string().trim().min(2, "Enter the pickup location.").max(180),
  destination: z.string().trim().min(2, "Enter the delivery location.").max(180),
  receiverName: optionalStr(160),
  description: optionalStr(180),
  pieces: optionalIntField(100_000),
  weightLbs: optionalIntField(1_000_000),
  reference: optionalStr(80),
  shipDate: optionalDateField,
  estimatedDelivery: optionalDateField,
  estimatedDeliveryEnd: optionalDateField,
});

function dateOnly(v?: string) {
  return v ? new Date(`${v}T00:00:00Z`) : null;
}

function shipmentData(d: z.infer<typeof shipmentSchema>) {
  return {
    service: d.service,
    quoteId: d.quoteId ?? null,
    shipperName: d.shipperName,
    contactName: d.contactName || null,
    contactEmail: d.contactEmail ? d.contactEmail.toLowerCase() : null,
    contactPhone: d.contactPhone || null,
    origin: d.origin,
    destination: d.destination,
    receiverName: d.receiverName || null,
    description: d.description || null,
    pieces: d.pieces ?? null,
    weightLbs: d.weightLbs ?? null,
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

  let shipment: { id: number } | null = null;
  for (let attempt = 0; attempt < 5 && !shipment; attempt++) {
    const trackingNumber = generateTrackingNumber();
    try {
      shipment = await prisma.shipment.create({
        data: {
          trackingNumber,
          status: "CREATED",
          ...shipmentData(parsed.data),
          events: {
            create: {
              status: "CREATED",
              description: "Shipment information received",
              location: parsed.data.origin,
            },
          },
        },
        select: { id: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue; // number clash → retry
      throw err;
    }
  }
  if (!shipment) return { error: "Couldn't generate a unique tracking number. Please try again." };

  // Mark the originating quote as booked.
  if (parsed.data.quoteId) {
    await prisma.quoteRequest
      .update({ where: { id: parsed.data.quoteId }, data: { status: "BOOKED" } })
      .catch(() => undefined);
    revalidatePath(`/admin/quotes/${parsed.data.quoteId}`);
  }

  revalidatePath("/admin/shipments");
  revalidatePath("/admin");
  redirect(`/admin/shipments/${shipment.id}?created=1`);
}

export async function updateShipmentAction(id: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await assertPermission("shipments.manage");

  const parsed = shipmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const shipment = await prisma.shipment.update({ where: { id }, data: shipmentData(parsed.data) });

  revalidatePath("/admin/shipments");
  revalidatePath(`/admin/shipments/${id}`);
  revalidatePath(`/track/${shipment.trackingNumber}`);
  return { ok: "Shipment details saved." };
}

const eventSchema = z.object({
  status: z.string().refine(isShipmentStatus, "Choose a status."),
  description: z.string().trim().min(2, "Enter what happened.").max(255),
  location: optionalStr(160),
  occurredAt: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Use the date-time picker.").optional(),
  ),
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
    prisma.trackingEvent.create({
      data: { shipmentId: id, status, description: d.description, location: d.location || null, occurredAt },
    }),
    prisma.shipment.update({
      where: { id },
      data: {
        status,
        ...(status === "DELIVERED" ? { deliveredAt: occurredAt, signedBy: d.signedBy || null } : {}),
      },
    }),
  ]);

  revalidatePath("/admin/shipments");
  revalidatePath(`/admin/shipments/${id}`);
  revalidatePath(`/track/${shipment.trackingNumber}`);
  return { ok: `Tracking updated — ${shipmentStatus(status).label}.` };
}

export async function deleteTrackingEventAction(shipmentId: number, eventId: number) {
  await assertPermission("shipments.manage");
  await prisma.trackingEvent.delete({ where: { id: eventId } });
  // Re-derive the shipment status from the latest remaining event.
  const latest = await prisma.trackingEvent.findFirst({ where: { shipmentId }, orderBy: { occurredAt: "desc" } });
  const shipment = await prisma.shipment.update({
    where: { id: shipmentId },
    data: { status: latest?.status ?? "CREATED", ...(latest?.status !== "DELIVERED" ? { deliveredAt: null, signedBy: null } : {}) },
  });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath(`/track/${shipment.trackingNumber}`);
  redirect(`/admin/shipments/${shipmentId}`);
}

export async function deleteShipmentAction(id: number) {
  await assertPermission("shipments.manage");
  await prisma.shipment.delete({ where: { id } });
  revalidatePath("/admin/shipments");
  redirect("/admin/shipments?deleted=1");
}

// ---------------------------------------------------------------------------
// Route legs ("Masterdetails")
// ---------------------------------------------------------------------------

const optionalDateTime = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Use the date-time picker.").optional(),
);

const legSchema = z.object({
  carrierRef: optionalStr(80),
  departurePoint: z.string().trim().min(2, "Enter the point of departure.").max(160),
  arrivalPoint: z.string().trim().min(2, "Enter the point of arrival.").max(160),
  estimatedDeparture: optionalDateTime,
  estimatedArrival: optionalDateTime,
  actualDeparture: optionalDateTime,
  actualArrival: optionalDateTime,
});

const toDate = (v?: string) => (v ? parseLocalDateTime(v) : null);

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
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, select: { trackingNumber: true } });
  revalidatePath(`/admin/shipments/${shipmentId}`);
  if (shipment) revalidatePath(`/track/${shipment.trackingNumber}`);
  redirect(`/admin/shipments/${shipmentId}`);
}
