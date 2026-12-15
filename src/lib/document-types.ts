/** Document type labels — browser-safe (no Node imports). */
export const DOCUMENT_TYPES = [
  { value: "COMMERCIAL_INVOICE", label: "Commercial invoice" },
  { value: "PACKING_LIST", label: "Packing list" },
  { value: "BILL_OF_LADING", label: "Bill of lading" },
  { value: "AIR_WAYBILL", label: "Air waybill" },
  { value: "CUSTOMS_DECLARATION", label: "Customs declaration" },
  { value: "PERMIT", label: "Permit / licence" },
  { value: "INSURANCE", label: "Insurance certificate" },
  { value: "PROOF_OF_PAYMENT", label: "Proof of payment" },
  { value: "OTHER", label: "Other" },
] as const;

export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number]["value"];

export function documentTypeLabel(v: string) {
  return DOCUMENT_TYPES.find((d) => d.value === v)?.label ?? v;
}

export function isDocumentType(v: unknown): v is DocumentTypeValue {
  return typeof v === "string" && DOCUMENT_TYPES.some((d) => d.value === v);
}

