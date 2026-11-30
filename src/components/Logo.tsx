import Link from "next/link";

export const BRAND_BLUE = "#3A84EF";

/**
 * The Vora Cargo "V" mark, traced from the logo.
 * Left stroke uses currentColor (black on light, white on dark); right stroke is brand blue.
 */
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 405 333" fill="none" aria-hidden="true">
      <polygon points="2,0 145,62 198,331 191,331" fill="currentColor" />
      <polygon points="403,0 255,66 207,331 213,331" fill={BRAND_BLUE} />
    </svg>
  );
}

/** Wordmark: "VORA" in currentColor, "CARGO" in brand blue (Michroma, like the logo). */
export function BrandWordmark({ stacked = true }: { stacked?: boolean }) {
  return (
    <span className={`brand-word ${stacked ? "stacked" : ""}`}>
      <span>VORA</span>
      <span className="blue">CARGO</span>
    </span>
  );
}

/**
 * Full brand lockup. `variant="image"` renders the original PNG logo (for light backgrounds);
 * `variant="svg"` (default) renders mark + wordmark that adapt to the surrounding text colour.
 */
export function Brand({ href = "/", variant = "svg" }: { href?: string; variant?: "svg" | "image" }) {
  return (
    <Link className="brand" href={href} aria-label="Vora Cargo home">
      {variant === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/logo.png" alt="Vora Cargo" className="brand-image" width={920} height={333} />
      ) : (
        <>
          <BrandMark />
          <BrandWordmark />
        </>
      )}
    </Link>
  );
}
