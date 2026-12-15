"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, X } from "lucide-react";

export function UpdateBar({ title, href }: { title: string; href: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="update-bar" role="status">
      <div className="rail">
        <Info size={20} />
        <span>
          <strong>Service update:</strong> {title} <Link href={href}>Read updates</Link>
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Dismiss"
          style={{ marginLeft: "auto", background: "transparent", border: 0, cursor: "pointer" }}
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
}
