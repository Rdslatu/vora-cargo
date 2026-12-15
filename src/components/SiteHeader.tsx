"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { SERVICES } from "@/lib/site";

const COMPANY_LINKS = [
  { href: "/about", label: "About Vora Cargo", blurb: "Who we are and what we stand for" },
  { href: "/news", label: "News and service updates", blurb: "Schedule changes and company news" },
  { href: "/guides", label: "Guides", blurb: "Customs paperwork, Incoterms, sea vs air" },
  { href: "/careers", label: "Careers", blurb: "Open roles on our Dili team" },
  { href: "/contact", label: "Contact", blurb: "Phone, WhatsApp, email and office" },
];

type Menu = "services" | "company" | null;

export function SiteHeader({
  overHero = false,
  customer,
}: {
  /** true on pages whose hero photo sits under the header */
  overHero?: boolean;
  customer?: { name: string } | null;
}) {
  const pathname = usePathname();
  const [menu, setMenu] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenu(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(null);
        setMobile(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const toggle = (m: Menu) => setMenu((cur) => (cur === m ? null : m));
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <header
        ref={ref}
        className="site-header"
        data-over-hero={overHero}
        data-scrolled={scrolled}
        data-menu-open={menu !== null || mobile}
      >
        <div className="header-inner">
          <Link className="header-logo" href="/" aria-label="Vora Cargo home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-white.png" alt="Vora Cargo" width={920} height={333} />
          </Link>

          <nav className="main-nav" aria-label="Main">
            <button type="button" aria-expanded={menu === "services"} aria-controls="menu-services" onClick={() => toggle("services")}>
              Services <ChevronDown size={14} strokeWidth={2.5} />
            </button>
            <Link href="/schedules" aria-current={isActive("/schedules") ? "page" : undefined}>
              Schedules
            </Link>
            <Link href="/track" aria-current={isActive("/track") ? "page" : undefined}>
              Track
            </Link>
            <button type="button" aria-expanded={menu === "company"} aria-controls="menu-company" onClick={() => toggle("company")}>
              Company <ChevronDown size={14} strokeWidth={2.5} />
            </button>
            <Link href="/contact" aria-current={isActive("/contact") ? "page" : undefined}>
              Contact
            </Link>
          </nav>

          <div className="header-actions">
            <span className="lang" aria-label="Language: English">
              <Globe size={16} /> EN
            </span>
            {customer ? (
              <Link className="login" href="/account">
                My Vora Cargo
              </Link>
            ) : (
              <Link className="login" href="/login">
                Log in
              </Link>
            )}
            <Link className="btn primary" href="/quote">
              Get a quote
            </Link>
            <button
              className="menu-toggle"
              type="button"
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              onClick={() => {
                setMobile((v) => !v);
                setMenu(null);
              }}
            >
              {mobile ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {menu === "services" && (
          <div className="mega" id="menu-services" role="region" aria-label="Services menu">
            <div className="mega-inner">
              <div className="mega-intro">
                <h3>Six ways we move your cargo</h3>
                <p>Combine them into one door-to-door shipment with one contact and one invoice.</p>
                <Link className="btn primary" href="/services">
                  All services
                </Link>
              </div>
              <div className="mega-grid">
                {SERVICES.map((s) => (
                  <Link key={s.key} href={`/services#${s.key}`} onClick={() => setMenu(null)}>
                    <strong>{s.name}</strong>
                    <small>{s.short}</small>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {menu === "company" && (
          <div className="mega" id="menu-company" role="region" aria-label="Company menu">
            <div className="mega-inner">
              <div className="mega-intro">
                <h3>Built in Dili, for Timor-Leste</h3>
                <p>A local logistics team moving cargo by sea, air and road since 2014.</p>
                <Link className="btn primary" href="/about">
                  About Vora Cargo
                </Link>
              </div>
              <div className="mega-grid">
                {COMPANY_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setMenu(null)}>
                    <strong>{l.label}</strong>
                    <small>{l.blurb}</small>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mobile-drawer" data-open={mobile}>
          <details>
            <summary>Services</summary>
            {SERVICES.map((s) => (
              <Link key={s.key} href={`/services#${s.key}`}>
                {s.name}
              </Link>
            ))}
          </details>
          <Link href="/schedules">Schedules</Link>
          <Link href="/track">Track</Link>
          <details>
            <summary>Company</summary>
            {COMPANY_LINKS.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </details>
          <Link href="/contact">Contact</Link>
          <Link href={customer ? "/account" : "/login"}>{customer ? "My Vora Cargo" : "Log in"}</Link>
          <Link className="btn primary" href="/quote">
            Get a quote
          </Link>
        </div>
      </header>
      {menu && <div className="mega-backdrop" onClick={() => setMenu(null)} aria-hidden="true" />}
    </>
  );
}
