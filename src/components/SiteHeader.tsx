"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "./Logo";

const NAV = [
  { href: "/#services", label: "Services" },
  { href: "/#fleet", label: "Our fleet" },
  { href: "/#coverage", label: "Coverage" },
  { href: "/#safety", label: "Safety" },
  { href: "/track", label: "Track a shipment" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand variant="image" />
        <nav className="desktop-nav" aria-label="Main navigation">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link className="button primary header-quote" href="/quote">
            Get a quote <ArrowUpRight size={16} />
          </Link>
          <button
            className="mobile-menu"
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={23} />}
          </button>
        </div>
      </div>
      <nav className="mobile-nav" data-open={open} aria-label="Mobile navigation">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
            {item.label}
          </Link>
        ))}
        <Link href="/quote" onClick={() => setOpen(false)}>
          Get a quote
        </Link>
      </nav>
    </header>
  );
}
