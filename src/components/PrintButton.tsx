"use client";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" className="track-print" onClick={() => window.print()}>
      {children}
    </button>
  );
}
