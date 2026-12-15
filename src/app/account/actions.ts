"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/customer-auth";
import { generateTrackingNumber } from "@/lib/tracking";
import type { ActionState } from "@/app/public-actions";

function firstIssue(err: z.ZodError) {
  return err.issues[0]?.message ?? "Invalid input.";
}

// ---------------------------------------------------------------------------
// Account settings
// ---------------------------------------------------------------------------

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
});

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireCustomer("/account/settings");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  await prisma.customer.update({
    where: { id: me.id },
    data: { name: parsed.data.name, company: parsed.data.company || null, phone: parsed.data.phone || null },
  });
  revalidatePath("/account", "layout");
  return { ok: "Details saved." };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireCustomer("/account/settings");
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  const c = await prisma.customer.findUnique({ where: { id: me.id } });
  if (!c || !(await bcrypt.compare(current, c.passwordHash))) return { error: "Current password is incorrect." };
  await prisma.customer.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return { ok: "Password changed." };
}

// ---------------------------------------------------------------------------
// Booking: customer accepts a priced quote → shipment with tracking number
// ---------------------------------------------------------------------------

export async function acceptQuoteAction(quoteId: number, formData: FormData) {
  const me = await requireCustomer(`/book/${quoteId}`);
  const quote = await prisma.quoteRequest.findFirst({ where: { id: quoteId, customerId: me.id } });
  if (!quote) redirect("/account/quotes");
  if (quote.status !== "QUOTED") redirect(`/book/${quoteId}?error=notquoted`);

  const pickupAddress = String(formData.get("pickupAddress") ?? "").trim().slice(0, 180);
  const deliveryAddress = String(formData.get("deliveryAddress") ?? "").trim().slice(0, 180);
  const reference = String(formData.get("reference") ?? "").trim().slice(0, 80);
  const accept = formData.get("accept") === "on";
  if (!accept) redirect(`/book/${quoteId}?error=accept`);

  // Avoid double booking.
  const existing = await prisma.shipment.findFirst({ where: { quoteId: quote.id }, select: { id: true } });
  if (existing) redirect(`/book/${quoteId}/confirmed?shipment=${existing.id}`);

  let shipmentId: number | null = null;
  for (let attempt = 0; attempt < 5 && !shipmentId; attempt++) {
    try {
      const s = await prisma.shipment.create({
        data: {
          trackingNumber: generateTrackingNumber(),
          status: "BOOKED",
          mode: quote.mode,
          quoteId: quote.id,
          customerId: me.id,
          shipperName: quote.company,
          contactName: quote.contactName,
          contactEmail: quote.email,
          contactPhone: quote.phone,
          origin: pickupAddress || quote.origin,
          destination: deliveryAddress || quote.destination,
          description: quote.commodity,
          pieces: quote.pieces,
          weightKg: quote.weightKg,
          volumeCbm: quote.volumeCbm,
          containerSize: quote.containerSize,
          reference: reference || null,
          shipDate: quote.readyDate,
          events: { create: { status: "BOOKED", description: "Booking confirmed", location: "Vora Cargo, Dili" } },
          documents: {
            create: [
              { type: "COMMERCIAL_INVOICE", title: "Commercial invoice", status: "REQUESTED", note: "Needed to lodge the customs declaration" },
              { type: "PACKING_LIST", title: "Packing list", status: "REQUESTED", note: "Needed to lodge the customs declaration" },
            ],
          },
        },
        select: { id: true },
      });
      shipmentId = s.id;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      throw err;
    }
  }
  if (!shipmentId) redirect(`/book/${quoteId}?error=retry`);

  await prisma.quoteRequest.update({ where: { id: quote.id }, data: { status: "BOOKED" } });
  revalidatePath("/account", "layout");
  revalidatePath("/admin", "layout");
  redirect(`/book/${quoteId}/confirmed?shipment=${shipmentId}`);
}

// ---------------------------------------------------------------------------
// Invoices: customer reports a bank transfer
// ---------------------------------------------------------------------------

export async function reportPaymentAction(invoiceId: number, formData: FormData) {
  const me = await requireCustomer(`/account/invoices/${invoiceId}`);
  const inv = await prisma.invoice.findFirst({ where: { id: invoiceId, shipment: { customerId: me.id } } });
  if (!inv) redirect("/account/invoices");
  if (inv.status !== "ISSUED") redirect(`/account/invoices/${invoiceId}`);
  const ref = String(formData.get("paymentRef") ?? "").trim().slice(0, 120);
  await prisma.invoice.update({ where: { id: inv.id }, data: { status: "PAYMENT_PENDING", paymentRef: ref || null } });
  revalidatePath("/account", "layout");
  revalidatePath("/admin/invoices");
  redirect(`/account/invoices/${invoiceId}?reported=1`);
}
