import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { makeReference, parseExtras, quoteRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";

/** POST /api/quotes — public endpoint used by the quote wizard. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ error: "Please fix the highlighted fields.", fieldErrors }, { status: 422 });
  }

  const d = parsed.data;
  if (d.website) return NextResponse.json({ ok: true, reference: makeReference() }, { status: 201 }); // honeypot

  const customer = await getCurrentCustomer().catch(() => null);
  const email = d.email.toLowerCase();
  // Attach to an existing customer account with the same email even when not signed in.
  const customerId = customer?.id ?? (await prisma.customer.findUnique({ where: { email }, select: { id: true } }))?.id ?? null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const quote = await prisma.quoteRequest.create({
        data: {
          reference: makeReference("QT"),
          mode: d.mode,
          origin: d.origin,
          destination: d.destination,
          readyDate: d.readyDate ? new Date(`${d.readyDate}T00:00:00Z`) : null,
          cargoType: d.cargoType,
          commodity: d.commodity,
          containerSize: d.mode === "SEA_FCL" && d.containerSize ? d.containerSize : null,
          pieces: d.pieces ?? null,
          weightKg: d.weightKg ?? null,
          volumeCbm: d.volumeCbm ?? null,
          dimensions: d.dimensions || null,
          hazardous: d.hazardous,
          extras: parseExtras(d.extras),
          notes: d.notes || null,
          contactName: d.contactName,
          company: d.company,
          email,
          phone: d.phone,
          consent: true,
          customerId,
        },
        select: { id: true, reference: true },
      });
      return NextResponse.json({ ok: true, ...quote, customerLinked: !!customerId }, { status: 201 });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      console.error("Failed to save quote request", err);
      return NextResponse.json({ error: "We couldn't save your request right now. Please try again shortly." }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "Please try again." }, { status: 500 });
}
