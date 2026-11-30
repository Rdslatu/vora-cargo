"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleHelp,
  LoaderCircle,
  LockKeyhole,
  Package,
  PackageCheck,
  Snowflake,
  Truck,
} from "lucide-react";
import { SERVICE_OPTIONS, type ServiceValue } from "@/lib/validation";

const ICONS: Record<ServiceValue, React.ReactNode> = {
  FTL: <Truck size={24} />,
  LTL: <Package size={24} />,
  REEFER: <Snowflake size={24} />,
  UNSURE: <CircleHelp size={24} />,
};

type FieldErrors = Record<string, string>;

function Field({
  id,
  label,
  error,
  hint,
  className = "",
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`form-field ${className} ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export function QuoteForm() {
  const [service, setService] = useState<ServiceValue>("FTL");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    setSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrors(json.fieldErrors ?? {});
        setFormError(json.error ?? "We couldn't send your request. Please check the form.");
        return;
      }

      setReference(json.reference);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Network error — please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  if (reference) {
    return (
      <div className="success-card" role="status">
        <span className="icon">
          <PackageCheck size={30} />
        </span>
        <h2>Request received.</h2>
        <p>
          Thanks — a Vora Cargo dispatcher will review your lane and reach out within one
          business day. Keep this reference handy:
        </p>
        <span className="ref">{reference}</span>
        <Link className="button dark" href="/">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <form className="freight-form" aria-label="Freight quote request" onSubmit={onSubmit} noValidate>
      {formError && (
        <div className="form-banner error" role="alert">
          {formError}
        </div>
      )}

      <div className="form-step-heading">
        <span>01</span>
        <div>
          <h2>Choose your service</h2>
          <p>Not sure? We&rsquo;ll help you find the right fit.</p>
        </div>
      </div>
      <fieldset className="service-select">
        <legend className="sr-only">Freight service</legend>
        {SERVICE_OPTIONS.map((opt) => (
          <label key={opt.value} className={service === opt.value ? "selected" : ""}>
            <input
              type="radio"
              name="service"
              value={opt.value}
              checked={service === opt.value}
              onChange={() => setService(opt.value)}
            />
            {ICONS[opt.value]}
            <strong>{opt.label}</strong>
            <small>{opt.hint}</small>
          </label>
        ))}
      </fieldset>

      <div className="form-step-heading">
        <span>02</span>
        <div>
          <h2>Tell us about the load</h2>
          <p>Fields marked with * are required.</p>
        </div>
      </div>
      <div className="form-grid">
        <Field id="origin" label="Pickup location *" error={errors.origin}>
          <input id="origin" name="origin" required maxLength={180} placeholder="City, state, ZIP code" autoComplete="off" />
        </Field>
        <Field id="destination" label="Delivery location *" error={errors.destination}>
          <input id="destination" name="destination" required maxLength={180} placeholder="City, state, ZIP code" autoComplete="off" />
        </Field>
        <Field id="pickupDate" label="Preferred pickup date" error={errors.pickupDate} hint="Leave blank if your timing is flexible.">
          <input id="pickupDate" name="pickupDate" type="date" />
        </Field>
        <Field id="commodity" label="What are you shipping? *" error={errors.commodity}>
          <input id="commodity" name="commodity" required maxLength={180} placeholder="e.g. packaged goods, produce, machinery" />
        </Field>
        <Field id="weightLbs" label="Total weight (lb)" error={errors.weightLbs}>
          <input id="weightLbs" name="weightLbs" type="number" min={1} max={1000000} step="any" placeholder="e.g. 24000" />
        </Field>
        <Field id="palletCount" label="Number of pallets" error={errors.palletCount}>
          <input id="palletCount" name="palletCount" type="number" min={1} max={10000} step={1} placeholder="e.g. 12" />
        </Field>
        <Field id="notes" label="Additional details" error={errors.notes} className="full-width">
          <textarea
            id="notes"
            name="notes"
            maxLength={3000}
            rows={4}
            placeholder="Dimensions, delivery windows, special handling, accessorial needs…"
          />
        </Field>
      </div>

      <div className="form-step-heading">
        <span>03</span>
        <div>
          <h2>Where can we reach you?</h2>
          <p>A real person will help with the next steps.</p>
        </div>
      </div>
      <div className="form-grid">
        <Field id="contactName" label="Full name *" error={errors.contactName}>
          <input id="contactName" name="contactName" required autoComplete="name" maxLength={120} placeholder="Your full name" />
        </Field>
        <Field id="company" label="Company *" error={errors.company}>
          <input id="company" name="company" required autoComplete="organization" maxLength={160} placeholder="Company name" />
        </Field>
        <Field id="email" label="Email address *" error={errors.email}>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
        </Field>
        <Field id="phone" label="Phone number *" error={errors.phone}>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" minLength={7} maxLength={40} placeholder="Your best contact number" />
        </Field>
      </div>

      {/* Honeypot: bots fill this, humans never see it. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form-submit-area">
        <label className="consent-label">
          <input type="checkbox" name="consent" required />
          <span>
            I agree that Vora Cargo may contact me about this freight inquiry. I have read the{" "}
            <Link href="/privacy">privacy policy</Link>. *
          </span>
        </label>
        {errors.consent && <span className="field-error">{errors.consent}</span>}
        <div className="submit-row">
          <button className="button primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                Sending… <LoaderCircle size={17} className="spin" />
              </>
            ) : (
              <>
                Request my quote <ArrowRight size={17} />
              </>
            )}
          </button>
          <span>
            <LockKeyhole size={14} /> Your details stay private.
          </span>
        </div>
        <p className="field-hint">
          Submitting this form does not book transport or create a payment obligation.
        </p>
      </div>
    </form>
  );
}
