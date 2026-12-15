"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { DOCUMENT_TYPES } from "@/lib/document-types";

/**
 * Upload form used by customers (portal) and staff (admin).
 * With `documentId` it fulfils a requested document; otherwise it adds a new one.
 */
export function DocumentUpload({
  shipmentId,
  documentId,
  defaultType = "COMMERCIAL_INVOICE",
  compact = false,
  admin = false,
}: {
  shipmentId: number;
  documentId?: number;
  defaultType?: string;
  compact?: boolean;
  admin?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("shipmentId", String(shipmentId));
    if (documentId) fd.set("documentId", String(documentId));
    try {
      const res = await fetch("/api/documents/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Upload failed.");
        return;
      }
      router.refresh();
      (e.target as HTMLFormElement).reset();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  const btn = admin ? "a-btn primary" : "btn primary sm";
  const input = admin ? "a-input" : "";

  return (
    <form className="upload-box" onSubmit={onSubmit} style={compact ? { padding: 12 } : undefined}>
      {!documentId && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <select name="type" defaultValue={defaultType} className={admin ? "a-select" : ""} style={{ minHeight: admin ? 30 : 44, padding: "0 10px", border: "1px solid #d9d9d9", width: "100%" }}>
            {DOCUMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <input name="title" placeholder="Title (optional)" className={input} style={{ minHeight: admin ? 30 : 44, padding: "0 10px", border: "1px solid #d9d9d9", width: "100%" }} />
        </div>
      )}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.docx,.doc" />
        <button className={btn} type="submit" disabled={busy}>
          <Upload size={14} /> {busy ? "Uploading…" : documentId ? "Upload this document" : "Upload"}
        </button>
      </div>
      {error && <span className="field-error">{error}</span>}
      {!compact && <span className="field-hint">PDF, image, Word or Excel. Max 15 MB.</span>}
    </form>
  );
}
