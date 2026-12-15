import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCurrentUser } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, deleteUpload, isDocumentType, storeUpload } from "@/lib/documents";

export const runtime = "nodejs";

/**
 * POST /api/documents/upload  (multipart/form-data)
 * fields: shipmentId, file, type?, title?, documentId? (to fulfil a requested document)
 * Allowed for the customer who owns the shipment, or staff with shipments.manage.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });

  const shipmentId = Number(form.get("shipmentId"));
  const documentId = form.get("documentId") ? Number(form.get("documentId")) : null;
  const file = form.get("file");
  const type = form.get("type");
  const title = String(form.get("title") ?? "").trim();

  if (!Number.isInteger(shipmentId)) return NextResponse.json({ error: "Missing shipment." }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "File is larger than 15 MB." }, { status: 413 });
  if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "Upload a PDF, image, Word or Excel file." }, { status: 415 });

  const [customer, staff] = await Promise.all([getCurrentCustomer().catch(() => null), getCurrentUser().catch(() => null)]);
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, select: { id: true, customerId: true, trackingNumber: true } });
  if (!shipment) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });

  const isOwner = !!customer && shipment.customerId === customer.id;
  const isStaff = !!staff && hasPermission(staff.permissions, "shipments.manage");
  if (!isOwner && !isStaff) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const { storedName, sizeBytes } = await storeUpload(file, `s${shipmentId}`);

  let doc;
  if (documentId) {
    const existing = await prisma.document.findUnique({ where: { id: documentId } });
    if (!existing || existing.shipmentId !== shipmentId) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    await deleteUpload(existing.storedName);
    doc = await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "UPLOADED",
        fileName: file.name,
        storedName,
        mimeType: file.type,
        sizeBytes,
        uploadedById: customer?.id ?? null,
        uploadedByStaff: !customer,
        note: null,
      },
    });
  } else {
    doc = await prisma.document.create({
      data: {
        shipmentId,
        type: isDocumentType(type) ? type : "OTHER",
        status: isStaff && !isOwner ? "APPROVED" : "UPLOADED",
        title: title || file.name,
        fileName: file.name,
        storedName,
        mimeType: file.type,
        sizeBytes,
        uploadedById: customer?.id ?? null,
        uploadedByStaff: !customer,
      },
    });
  }

  revalidatePath(`/account/shipments/${shipmentId}`);
  revalidatePath(`/admin/shipments/${shipmentId}`);
  revalidatePath("/account");
  return NextResponse.json({ ok: true, id: doc.id });
}
