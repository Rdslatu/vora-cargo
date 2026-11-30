import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { makeReference, quoteRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";

/**
 * POST /api/quotes — public endpoint used by the quote form.
 */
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
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors },
      { status: 422 },
    );
  }

  const d = parsed.data;

  // Honeypot hit → pretend success, store nothing.
  if (d.website) {
    return NextResponse.json({ ok: true, reference: makeReference() }, { status: 201 });
  }

  // Retry on the (very unlikely) reference collision.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const quote = await prisma.quoteRequest.create({
        data: {
          reference: makeReference(),
          service: d.service,
          origin: d.origin,
          destination: d.destination,
          pickupDate: d.pickupDate ? new Date(`${d.pickupDate}T00:00:00Z`) : null,
          commodity: d.commodity,
          weightLbs: d.weightLbs ?? null,
          palletCount: d.palletCount ?? null,
          notes: d.notes || null,
          contactName: d.contactName,
          company: d.company,
          email: d.email.toLowerCase(),
          phone: d.phone,
          consent: true,
        },
        select: { id: true, reference: true },
      });
      return NextResponse.json({ ok: true, ...quote }, { status: 201 });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      console.error("Failed to save quote request", err);
      return NextResponse.json(
        { error: "We couldn't save your request right now. Please try again shortly." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ error: "Please try again." }, { status: 500 });
}
