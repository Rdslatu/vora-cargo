"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

export function TrackSearch({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const n = normalizeTrackingNumber(value);
    if (!n) return setError("Enter a tracking number.");
    if (!isValidTrackingNumber(n)) return setError("That doesn't look like a Vora Cargo tracking number (VC + 10 digits).");
    setError(null);
    router.push(`/track/${n}`);
  }

  return (
    <form className={`track-search ${compact ? "compact" : ""}`} onSubmit={onSubmit} role="search">
      <label htmlFor="tracking-number" className={compact ? "sr-only" : ""}>
        Tracking number
      </label>
      <div className="track-search-row">
        <input
          id="tracking-number"
          name="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. VC 4821 0937 55"
          autoComplete="off"
          inputMode="text"
          spellCheck={false}
          aria-invalid={!!error}
        />
        <button className="button primary" type="submit">
          <Search size={17} /> Track
        </button>
      </div>
      {error ? <span className="field-error">{error}</span> : !compact && <span className="field-hint">Find it in your booking confirmation email. Spaces and dashes are fine.</span>}
    </form>
  );
}
