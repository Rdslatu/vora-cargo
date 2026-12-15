import path from "node:path";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";

export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
]);

export { DOCUMENT_TYPES, documentTypeLabel, isDocumentType, type DocumentTypeValue } from "./document-types";

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120) || "file";
}

/** Saves an uploaded File to storage/uploads and returns the stored name. */
export async function storeUpload(file: File, prefix: string) {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const stored = `${prefix}-${Date.now()}-${safeName(file.name)}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, stored), bytes);
  return { storedName: stored, sizeBytes: bytes.length };
}

export async function readUpload(storedName: string) {
  // storedName never contains path separators (see safeName) but guard anyway.
  const full = path.join(UPLOAD_DIR, path.basename(storedName));
  return readFile(full);
}

export async function deleteUpload(storedName?: string | null) {
  if (!storedName) return;
  await unlink(path.join(UPLOAD_DIR, path.basename(storedName))).catch(() => undefined);
}
