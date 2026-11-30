import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid rail">
        <div className="footer-brand">
          <Brand />
          <p>
            Texas roots. Southwest reach.
            <br />
            Freight moved with purpose.
          </p>
          <Link className="text-link" href="/quote">
            Talk freight with our team <ArrowUpRight size={16} />
          </Link>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <nav aria-label="Footer navigation">
            <Link href="/#services">Our services</Link>
            <Link href="/#fleet">Fleet &amp; equipment</Link>
            <Link href="/#coverage">Service coverage</Link>
            <Link href="/#safety">Safety &amp; compliance</Link>
          </nav>
        </div>
        <div>
          <p className="eyebrow">Let&rsquo;s connect</p>
          <nav aria-label="Contact links">
            <Link href="/quote">Request a freight quote</Link>
            <Link href="/track">Track a shipment</Link>
            <a href="mailto:dispatch@voracargo.com">dispatch@voracargo.com</a>
            <a href="tel:+15550100200">+1 (555) 010-0200</a>
            <Link href="/admin">Team login</Link>
          </nav>
        </div>
        <div>
          <p className="eyebrow">Our territory</p>
          <p>Texas &amp; the Southwest</p>
          <p className="footer-territory">
            Full truckload
            <br />
            Less than truckload
            <br />
            Refrigerated transport
          </p>
        </div>
      </div>
      <div className="footer-bottom rail">
        <span>© {new Date().getFullYear()} Vora Cargo. All rights reserved.</span>
        <span>Built for the long haul.</span>
        <a href="#top" aria-label="Back to top">
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
