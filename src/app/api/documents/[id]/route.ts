import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCurrentUser } from "@/lib/current-user";
import { readUpload } from "@/lib/documents";

export const runtime = "nodejs";

/** GET /api/documents/:id — downloads a stored document (owner customer or any staff). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const doc = await prisma.document.findUnique({ where: { id: docId }, include: { shipment: { select: { customerId: true } } } });
  if (!doc || !doc.storedName) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const [customer, staff] = await Promise.all([getCurrentCustomer().catch(() => null), getCurrentUser().catch(() => null)]);
  const allowed = !!staff || (!!customer && doc.shipment.customerId === customer.id);
  if (!allowed) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  try {
    const bytes = await readUpload(doc.storedName);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": doc.mimeType ?? "application/octet-stream",
        "Content-Disposition": `inline; filename="${(doc.fileName ?? "document").replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File missing on disk." }, { status: 410 });
  }
}
