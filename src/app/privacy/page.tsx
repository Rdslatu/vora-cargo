import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <section className="page-intro">
          <div className="rail">
            <p className="eyebrow">Legal</p>
            <h1>Privacy policy.</h1>
          </div>
        </section>
        <section className="section">
          <div className="rail" style={{ maxWidth: 760, display: "grid", gap: 18 }}>
            <p>
              When you request a freight quote, Vora Cargo collects the shipment details and
              contact information you provide so our dispatch team can review your lane and
              respond. We store this information in our own systems and use it only to follow up
              on your inquiry and to fulfil any service you later book with us.
            </p>
            <p>
              We do not sell your information and we do not share it with third parties except
              carriers or partners directly involved in moving your freight. You can ask us to
              delete your inquiry at any time by emailing dispatch@voracargo.com.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
