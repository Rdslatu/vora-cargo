import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { COMPANY, SERVICES } from "@/lib/site";
import { BrandMark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <BrandMark className="mark" />
      <div className="footer-grid rail">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.png" alt="Vora Cargo" width={920} height={333} />
          <p>
            <MapPin size={16} /> {COMPANY.address}
          </p>
          <p>
            <Phone size={16} /> <a href={COMPANY.phoneHref}>{COMPANY.phone}</a>
          </p>
          <p>
            <Mail size={16} /> <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          </p>
        </div>
        <div>
          <h4>Services</h4>
          <nav aria-label="Services">
            {SERVICES.map((s) => (
              <Link key={s.key} href={`/services#${s.key}`}>
                {s.name}
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <h4>Online tools</h4>
          <nav aria-label="Online tools">
            <Link href="/quote">Get a quote</Link>
            <Link href="/track">Track a shipment</Link>
            <Link href="/schedules">Schedules</Link>
            <Link href="/account">My Vora Cargo</Link>
          </nav>
        </div>
        <div>
          <h4>Company</h4>
          <nav aria-label="Company">
            <Link href="/about">About Vora Cargo</Link>
            <Link href="/news">News</Link>
            <Link href="/guides">Guides</Link>
            <Link href="/careers">Careers</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </div>
      <div className="footer-bottom rail">
        <span>© {new Date().getFullYear()} Vora Cargo. All rights reserved.</span>
        <nav aria-label="Legal and social">
          <Link href="/legal/terms">Terms</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <a href={COMPANY.social.facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
          <a href={COMPANY.social.instagram} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href={COMPANY.social.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <Link href="/admin">Staff</Link>
        </nav>
      </div>
    </footer>
  );
}
