"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, LoaderCircle, MapPin, Package, ShieldCheck, User } from "lucide-react";
import { CARGO_TYPES, CONTAINER_SIZES, EXTRA_OPTIONS, MODE_OPTIONS, extraLabel, modeLabel, type ExtraValue, type ModeValue } from "@/lib/validation";
import { ModeIcon } from "@/components/ServiceIcon";

type Form = {
  mode: ModeValue;
  origin: string;
  destination: string;
  readyDate: string;
  cargoType: string;
  commodity: string;
  containerSize: string;
  pieces: string;
  weightKg: string;
  volumeCbm: string;
  dimensions: string;
  hazardous: boolean;
  extras: ExtraValue[];
  notes: string;
  contactName: string;
  company: string;
  email: string;
  phone: string;
  consent: boolean;
};

const STEPS = [
  { key: "route", label: "Route", icon: MapPin, title: "Where is it going?" },
  { key: "cargo", label: "Cargo", icon: Package, title: "What are you shipping?" },
  { key: "services", label: "Services", icon: ShieldCheck, title: "What should we take care of?" },
  { key: "details", label: "Your details", icon: User, title: "Where can we reach you?" },
];

export function QuoteWizard({
  initial,
  customer,
}: {
  initial: Partial<Pick<Form, "mode" | "origin" | "destination">> & { industry?: string };
  customer?: { name: string; email: string; company: string | null; phone: string | null; verified: boolean } | null;
}) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>({
    mode: initial.mode ?? "SEA_FCL",
    origin: initial.origin ?? "",
    destination: initial.destination ?? "Dili",
    readyDate: "",
    cargoType: initial.industry ? "General cargo" : "General cargo",
    commodity: "",
    containerSize: "20 ft",
    pieces: "",
    weightKg: "",
    volumeCbm: "",
    dimensions: "",
    hazardous: false,
    extras: ["customs", "delivery"],
    notes: initial.industry ? `Industry: ${initial.industry}\n` : "",
    contactName: customer?.name ?? "",
    company: customer?.company ?? "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
    consent: !!customer,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; customer: boolean } | null>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));
  const toggleExtra = (e: ExtraValue) => set("extras", f.extras.includes(e) ? f.extras.filter((x) => x !== e) : [...f.extras, e]);

  const stepErrors = useMemo(() => {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (f.origin.trim().length < 2) e.origin = "Enter where we pick up from.";
      if (f.destination.trim().length < 2) e.destination = "Enter where it's going.";
    }
    if (step === 1) {
      if (f.commodity.trim().length < 2) e.commodity = "Describe the goods.";
    }
    if (step === 3) {
      if (f.contactName.trim().length < 2) e.contactName = "Enter your full name.";
      if (f.company.trim().length < 1) e.company = "Enter your company or organisation.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = "Enter a valid email address.";
      if (f.phone.trim().length < 6) e.phone = "Enter a phone or WhatsApp number.";
      if (!f.consent) e.consent = "Please agree so we can contact you.";
    }
    return e;
  }, [step, f]);

  function next() {
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (Object.keys(stepErrors).length) return setErrors(stepErrors);
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, containerSize: f.mode === "SEA_FCL" ? f.containerSize : "" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        setFormError(json.error ?? "We couldn't send your request. Please check the form.");
        // jump to the step that has the first error
        const k = Object.keys(json.fieldErrors ?? {})[0];
        if (k) setStep(["origin", "destination", "readyDate"].includes(k) ? 0 : ["commodity", "pieces", "weightKg", "volumeCbm", "cargoType"].includes(k) ? 1 : ["extras", "notes"].includes(k) ? 2 : 3);
        return;
      }
      setDone({ reference: json.reference, customer: !!json.customerLinked });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Network error — please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  const progress = ((step + 1) / STEPS.length) * 100;
  const inp = (k: keyof Form, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => ({
    id: `q-${k}`,
    name: k,
    value: String(f[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value as never),
    ...extra,
  });

  if (done) {
    return (
      <div className="wizard-panel" style={{ textAlign: "center", maxWidth: 760, margin: "0 auto" }}>
        <span style={{ display: "inline-grid", placeItems: "center", width: 72, height: 72, borderRadius: "50%", background: "#3a84ef", color: "#fff", marginBottom: 18 }}>
          <Check size={34} />
        </span>
        <h2>Request received</h2>
        <p className="lead" style={{ margin: "0 auto 18px" }}>
          Thanks — our Dili team will reply with a price within one working day. Your reference is
        </p>
        <p style={{ fontSize: 32, fontWeight: 700, letterSpacing: "0.04em", marginBottom: 24 }}>{done.reference}</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          {customer ? (
            <Link className="btn primary" href="/account/quotes">
              See my quotes
            </Link>
          ) : (
            <Link className="btn primary" href={`/register?next=${encodeURIComponent("/account/quotes")}`}>
              Create an account to book online
            </Link>
          )}
          <Link className="btn outline" href="/">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <ol className="wizard-steps">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.key} className={i === step ? "active" : i < step ? "done" : ""}>
              <span className="ring">{i < step ? <Check size={22} /> : <Icon size={22} />}</span>
              <span>
                <small>Step {i + 1}</small>
                <strong>{s.label}</strong>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="wizard">
        <div className="wizard-panel">
          {formError && (
            <div className="form-banner" role="alert" style={{ marginBottom: 18 }}>
              {formError}
            </div>
          )}
          <h2>{STEPS[step].title}</h2>

          {step === 0 && (
            <div className="form">
              <div>
                <h3>How do you want to ship?</h3>
                <div className="option-grid" role="radiogroup">
                  {MODE_OPTIONS.map((m) => (
                    <label key={m.value} className={`option ${f.mode === m.value ? "selected" : ""}`}>
                      <input type="radio" name="mode" value={m.value} checked={f.mode === m.value} onChange={() => set("mode", m.value)} />
                      <ModeIcon mode={m.value} size={24} className="ico" />
                      <span>
                        <strong>{m.label}</strong>
                        <small>{m.hint}</small>
                      </span>
                      <span className="tick">
                        <Check size={16} />
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-grid three">
                <div className={`field ${errors.origin ? "has-error" : ""}`}>
                  <label htmlFor="q-origin">Pick up from *</label>
                  <input {...inp("origin", { placeholder: "City, port or address", autoComplete: "off" })} />
                  {errors.origin && <span className="field-error">{errors.origin}</span>}
                </div>
                <div className={`field ${errors.destination ? "has-error" : ""}`}>
                  <label htmlFor="q-destination">Deliver to *</label>
                  <input {...inp("destination", { placeholder: "City, port or address", autoComplete: "off" })} />
                  {errors.destination && <span className="field-error">{errors.destination}</span>}
                </div>
                <div className="field">
                  <label htmlFor="q-readyDate">Cargo ready on</label>
                  <input {...inp("readyDate", { type: "date" })} />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="form">
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="q-cargoType">Type of cargo</label>
                  <select id="q-cargoType" value={f.cargoType} onChange={(e) => set("cargoType", e.target.value)}>
                    {CARGO_TYPES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className={`field ${errors.commodity ? "has-error" : ""}`}>
                  <label htmlFor="q-commodity">Describe the goods *</label>
                  <input {...inp("commodity", { placeholder: "e.g. 24 pallets of tiles, one excavator" })} />
                  {errors.commodity && <span className="field-error">{errors.commodity}</span>}
                </div>
                {f.mode === "SEA_FCL" && (
                  <div className="field">
                    <label htmlFor="q-containerSize">Container size</label>
                    <select id="q-containerSize" value={f.containerSize} onChange={(e) => set("containerSize", e.target.value)}>
                      {CONTAINER_SIZES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="field">
                  <label htmlFor="q-pieces">Pieces / pallets</label>
                  <input {...inp("pieces", { type: "number", min: 0, placeholder: "e.g. 12" })} />
                </div>
                <div className="field">
                  <label htmlFor="q-weightKg">Total weight (kg)</label>
                  <input {...inp("weightKg", { type: "number", min: 0, placeholder: "e.g. 8000" })} />
                </div>
                <div className="field">
                  <label htmlFor="q-volumeCbm">Volume (m³)</label>
                  <input {...inp("volumeCbm", { type: "number", min: 0, step: "0.1", placeholder: "e.g. 18.5" })} />
                  <span className="field-hint">Needed for shared containers and air freight.</span>
                </div>
                <div className="field">
                  <label htmlFor="q-dimensions">Largest piece (L × W × H)</label>
                  <input {...inp("dimensions", { placeholder: "e.g. 6.0 × 2.4 × 2.6 m" })} />
                </div>
              </div>
              <label className="check">
                <input type="checkbox" checked={f.hazardous} onChange={(e) => set("hazardous", e.target.checked)} />
                <span>Includes dangerous goods (fuel, chemicals, batteries, gas cylinders…)</span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="form">
              <div>
                <h3>Extras</h3>
                <div className="option-grid">
                  {EXTRA_OPTIONS.map((e) => {
                    const on = f.extras.includes(e.value);
                    return (
                      <label key={e.value} className={`option ${on ? "selected" : ""}`}>
                        <input type="checkbox" checked={on} onChange={() => toggleExtra(e.value)} />
                        <span>
                          <strong>{e.label}</strong>
                          <small>{e.hint}</small>
                        </span>
                        <span className="tick">
                          <Check size={16} />
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="field">
                <label htmlFor="q-notes">Anything else we should know?</label>
                <textarea id="q-notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} maxLength={3000} placeholder="Delivery windows, site access, permits you already have, Incoterm with your supplier…" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="form">
              <div className="form-grid">
                <div className={`field ${errors.contactName ? "has-error" : ""}`}>
                  <label htmlFor="q-contactName">Full name *</label>
                  <input {...inp("contactName", { autoComplete: "name" })} />
                  {errors.contactName && <span className="field-error">{errors.contactName}</span>}
                </div>
                <div className={`field ${errors.company ? "has-error" : ""}`}>
                  <label htmlFor="q-company">Company or organisation *</label>
                  <input {...inp("company", { autoComplete: "organization" })} />
                  {errors.company && <span className="field-error">{errors.company}</span>}
                </div>
                <div className={`field ${errors.email ? "has-error" : ""}`}>
                  <label htmlFor="q-email">Email *</label>
                  <input {...inp("email", { type: "email", autoComplete: "email" })} />
                  {errors.email && <span className="field-error">{errors.email}</span>}
                </div>
                <div className={`field ${errors.phone ? "has-error" : ""}`}>
                  <label htmlFor="q-phone">Phone or WhatsApp *</label>
                  <input {...inp("phone", { type: "tel", autoComplete: "tel" })} />
                  {errors.phone && <span className="field-error">{errors.phone}</span>}
                </div>
              </div>
              <label className="check">
                <input type="checkbox" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} />
                <span>
                  I agree that Vora Cargo may contact me about this request and I have read the <Link href="/legal/privacy">privacy policy</Link>. *
                </span>
              </label>
              {errors.consent && <span className="field-error">{errors.consent}</span>}
              <p className="field-hint">Requesting a quote does not book transport or create a payment obligation.</p>
            </div>
          )}

          <div className="wizard-nav">
            {step > 0 ? (
              <button className="btn outline" type="button" onClick={() => setStep((s) => s - 1)}>
                <ChevronLeft size={18} /> Back
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <button className="btn primary" type="button" onClick={next}>
                Continue <ChevronRight size={18} />
              </button>
            ) : (
              <button className="btn primary" type="button" onClick={submit} disabled={submitting}>
                {submitting ? (
                  <>
                    Sending… <LoaderCircle size={18} />
                  </>
                ) : (
                  <>
                    Request my quote <ChevronRight size={18} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <aside>
          <div className="summary">
            <h3>Your request</h3>
            <div className="bar">
              <span style={{ width: `${progress}%` }} />
            </div>
            <dl>
              <div>
                <dt>Mode</dt>
                <dd>
                  {modeLabel(f.mode)}
                  {f.mode === "SEA_FCL" && f.containerSize ? ` (${f.containerSize})` : ""}
                </dd>
              </div>
              <div>
                <dt>From</dt>
                <dd>{f.origin || "-"}</dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>{f.destination || "-"}</dd>
              </div>
              <div>
                <dt>Ready</dt>
                <dd>{f.readyDate || "Flexible"}</dd>
              </div>
              <div>
                <dt>Cargo</dt>
                <dd>{f.commodity || f.cargoType}</dd>
              </div>
              <div>
                <dt>Extras</dt>
                <dd>{f.extras.length ? f.extras.map(extraLabel).join(", ") : "None"}</dd>
              </div>
            </dl>
          </div>
          <div className="side-card">
            <h3>Prefer to talk?</h3>
            <p>Call our Dili office or message us on WhatsApp and we&rsquo;ll price it with you on the phone.</p>
            <div>
              <Link className="btn white" href="/contact" style={{ border: "1px solid #c7d3e6" }}>
                Contact us
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
