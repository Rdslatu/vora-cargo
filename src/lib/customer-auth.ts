import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signPayload, verifyPayload, sessionCookieOptions } from "@/lib/auth";

export const CUSTOMER_COOKIE = "vc_customer_session";

export type CustomerSession = { cid: number; exp: number };

export async function createCustomerToken(customerId: number, remember = false) {
  const ttl = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12;
  return signPayload({ cid: customerId, exp: Math.floor(Date.now() / 1000) + ttl } satisfies CustomerSession);
}

export async function verifyCustomerToken(token?: string | null): Promise<CustomerSession | null> {
  const data = await verifyPayload<CustomerSession>(token);
  if (!data || typeof data.cid !== "number") return null;
  return data;
}

export function customerCookieOptions(remember = false) {
  return { ...sessionCookieOptions, maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12 };
}

export type CurrentCustomer = {
  id: number;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  verified: boolean;
};

/** Signed-in customer for this request (cached per request). */
export const getCurrentCustomer = cache(async (): Promise<CurrentCustomer | null> => {
  const session = await verifyCustomerToken((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (!session) return null;
  const c = await prisma.customer.findUnique({ where: { id: session.cid } });
  if (!c || !c.active) return null;
  return { id: c.id, name: c.name, email: c.email, company: c.company, phone: c.phone, verified: c.verified };
});

export async function requireCustomer(next = "/account"): Promise<CurrentCustomer> {
  const c = await getCurrentCustomer();
  if (!c) redirect(`/login?next=${encodeURIComponent(next)}`);
  return c;
}
