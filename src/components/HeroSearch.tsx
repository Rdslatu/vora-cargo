"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Tag } from "lucide-react";
import { isValidTrackingNumber, normalizeTrackingNumber } from "@/lib/tracking";

type Tab = "track" | "schedules" | "price";

/** The Track / Schedules / Price widget that floats over the home hero. */
export function HeroSearch({ initialTab = "track", only }: { initialTab?: Tab; only?: Tab }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(only ?? initialTab);
  const [error, setError] = useState<string | null>(null);

  function onTrack(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = new FormData(e.currentTarget).get("number")?.toString() ?? "";
    const n = normalizeTrackingNumber(raw);
    if (!n) return setError("Enter your tracking or booking number.");
    if (!isValidTrackingNumber(n)) return setError("That doesn't look like a Vora Cargo number (VC + 10 digits).");
    setError(null);
    router.push(`/track/${n}`);
  }

  function onSchedules(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const sp = new URLSearchParams();
    for (const k of ["from", "to", "mode"]) {
      const v = fd.get(k)?.toString().trim();
      if (v) sp.set(k, v);
    }
    router.push(`/schedules${sp.size ? `?${sp}` : ""}`);
  }

  function onPrice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const sp = new URLSearchParams();
    for (const k of ["mode", "origin", "destination"]) {
      const v = fd.get(k)?.toString().trim();
      if (v) sp.set(k, v);
    }
    router.push(`/quote${sp.size ? `?${sp}` : ""}`);
  }

  return (
    <div className="hero-widget">
      {!only && (
        <div className="hero-tabs" role="tablist">
          <button role="tab" type="button" aria-selected={tab === "track"} onClick={() => setTab("track")}>
            <MapPin size={16} /> <span>Track</span>
          </button>
          <button role="tab" type="button" aria-selected={tab === "schedules"} onClick={() => setTab("schedules")}>
            <CalendarDays size={16} /> <span>Schedules</span>
          </button>
          <button role="tab" type="button" aria-selected={tab === "price"} onClick={() => setTab("price")}>
            <Tag size={16} /> <span>Price</span>
          </button>
        </div>
      )}

      {tab === "track" && (
        <form onSubmit={onTrack} role="search">
          <label htmlFor="hero-track">Booking, container or tracking number</label>
          <div className="hero-row">
            <input id="hero-track" name="number" placeholder="e.g. VC 4821 0937 56" autoComplete="off" spellCheck={false} aria-invalid={!!error} />
            <button className="btn primary" type="submit">
              Track
            </button>
          </div>
          {error ? (
            <p className="hint" style={{ color: "#c62828" }}>
              {error}
            </p>
          ) : (
            <p className="hint">
              No reference yet? <a href="/track">See how tracking works</a>
            </p>
          )}
        </form>
      )}

      {tab === "schedules" && (
        <form onSubmit={onSchedules}>
          <label htmlFor="hero-from">Find a sailing, flight or truck run</label>
          <div className="hero-row four">
            <select name="mode" aria-label="Mode" defaultValue="">
              <option value="">All modes</option>
              <option value="Sea">Sea</option>
              <option value="Air">Air</option>
              <option value="Road">Road</option>
            </select>
            <input id="hero-from" name="from" placeholder="From, e.g. Darwin" />
            <input name="to" placeholder="To, e.g. Dili" />
            <button className="btn primary" type="submit">
              Search
            </button>
          </div>
        </form>
      )}

      {tab === "price" && (
        <form onSubmit={onPrice}>
          <label htmlFor="hero-origin">Price a shipment</label>
          <div className="hero-row four">
            <select name="mode" aria-label="Mode" defaultValue="SEA_FCL">
              <option value="SEA_FCL">Sea, full container</option>
              <option value="SEA_LCL">Sea, shared container</option>
              <option value="AIR">Air</option>
              <option value="ROAD">Road</option>
            </select>
            <input id="hero-origin" name="origin" placeholder="Pick up from" />
            <input name="destination" placeholder="Deliver to" />
            <button className="btn primary" type="submit">
              Get a price
            </button>
          </div>
          <p className="hint">Account holders see prices instantly. Everyone else hears back within one working day.</p>
        </form>
      )}
    </div>
  );
}
