"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { customerLogoutAction } from "@/app/public-actions";

const ITEMS = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/shipments", label: "Shipments" },
  { href: "/account/quotes", label: "Quotes" },
  { href: "/account/invoices", label: "Invoices" },
  { href: "/account/settings", label: "Account" },
];

export function PortalNav() {
  const pathname = usePathname();
  return (
    <nav className="portal-nav" aria-label="My Vora Cargo">
      <div className="rail">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} className={(i.exact ? pathname === i.href : pathname.startsWith(i.href)) ? "active" : ""}>
            {i.label}
          </Link>
        ))}
        <form action={customerLogoutAction} style={{ marginLeft: "auto" }}>
          <button type="submit" style={{ background: "transparent", border: 0, padding: "16px 14px", fontWeight: 700, fontSize: 15, cursor: "pointer", color: "#5c5c5c" }}>
            Log out
          </button>
        </form>
      </div>
    </nav>
  );
}
