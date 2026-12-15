"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { contactMessageSchema } from "@/lib/validation";
import { CUSTOMER_COOKIE, createCustomerToken, customerCookieOptions, getCurrentCustomer } from "@/lib/customer-auth";

export type ActionState = { error?: string; ok?: string } | undefined;

function firstIssue(err: z.ZodError) {
  return err.issues[0]?.message ?? "Invalid input.";
}

// ---------------------------------------------------------------------------
// Contact form
// ---------------------------------------------------------------------------

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = contactMessageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  if (d.website) return { ok: "Thanks — we'll be in touch." }; // honeypot

  const customer = await getCurrentCustomer().catch(() => null);
  await prisma.contactMessage.create({
    data: {
      topic: d.topic,
      name: d.name,
      company: d.company || null,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      reference: d.reference || null,
      message: d.message,
      customerId: customer?.id ?? null,
    },
  });
  return { ok: "Thanks — your message is with our Dili team. We reply within one working day." };
}

// ---------------------------------------------------------------------------
// Customer auth
// ---------------------------------------------------------------------------

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email.").max(254),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  consent: z.preprocess((v) => v === "on" || v === true, z.literal(true, { error: "Please accept the terms to continue." })),
});

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  const email = d.email.toLowerCase();

  if (await prisma.customer.findUnique({ where: { email } })) {
    return { error: "An account with that email already exists. Try logging in." };
  }

  const customer = await prisma.customer.create({
    data: {
      name: d.name,
      company: d.company || null,
      email,
      phone: d.phone || null,
      passwordHash: await bcrypt.hash(d.password, 10),
      lastLoginAt: new Date(),
    },
  });

  // Link any earlier quote requests made with this email.
  await prisma.quoteRequest.updateMany({ where: { email, customerId: null }, data: { customerId: customer.id } }).catch(() => undefined);
  await prisma.shipment.updateMany({ where: { contactEmail: email, customerId: null }, data: { customerId: customer.id } }).catch(() => undefined);

  const token = await createCustomerToken(customer.id, true);
  (await cookies()).set(CUSTOMER_COOKIE, token, customerCookieOptions(true));

  const next = String(formData.get("next") ?? "/account");
  redirect(next.startsWith("/") ? next : "/account");
}

export async function customerLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const next = String(formData.get("next") ?? "/account");

  if (!email || !password) return { error: "Enter your email and password." };

  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer || !(await bcrypt.compare(password, customer.passwordHash))) {
    return { error: "Incorrect email or password." };
  }
  if (!customer.active) return { error: "This account is closed. Contact us to reopen it." };

  await prisma.customer.update({ where: { id: customer.id }, data: { lastLoginAt: new Date() } });
  const token = await createCustomerToken(customer.id, remember);
  (await cookies()).set(CUSTOMER_COOKIE, token, customerCookieOptions(remember));

  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
}

export async function customerLogoutAction() {
  (await cookies()).delete(CUSTOMER_COOKIE);
  redirect("/");
}
