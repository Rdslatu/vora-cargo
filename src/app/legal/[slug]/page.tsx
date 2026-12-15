import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COMPANY } from "@/lib/site";
import { PublicShell } from "@/components/PublicShell";

const PAGES: Record<string, { title: string; updated: string; sections: [string, string][] }> = {
  privacy: {
    title: "Privacy policy",
    updated: "1 December 2026",
    sections: [
      ["What we collect", `When you request a quote, book a shipment, open a My Vora Cargo account or contact us, we collect the details you give us: your name, company, email, phone number, the shipment details and any documents you upload (such as commercial invoices and packing lists).`],
      ["How we use it", `We use this information to price and move your shipment, prepare customs declarations, send tracking updates and invoices, and answer your questions. Shipment and customs documents are shared only with the carriers, ports and government agencies involved in moving and clearing your cargo.`],
      ["Where it is stored", `Your information is stored on ${COMPANY.name}'s own systems. Account passwords are stored only as salted hashes. We keep shipment records for as long as the law and our carriers' terms require, then delete them.`],
      ["Your choices", `You can see and update your details in My Vora Cargo at any time. To close your account or ask us to delete your data, email ${COMPANY.email}. We never sell your information or use it for advertising.`],
      ["Cookies", `We use one cookie to keep you signed in to My Vora Cargo and no advertising or tracking cookies.`],
    ],
  },
  terms: {
    title: "Terms of service",
    updated: "1 December 2026",
    sections: [
      ["Quotes", `A quote is an offer to carry the cargo described, on the route and dates stated, and is valid until the date shown on the quote. Prices exclude duties and taxes unless listed as a line item, and may change if the cargo differs from what was declared.`],
      ["Bookings", `A booking is confirmed when you accept a quote in My Vora Cargo or in writing and we issue a tracking number. Cargo and complete documents must reach us by the cut-off shown on the schedule to make the stated departure.`],
      ["Documents and customs", `You are responsible for the accuracy of the commercial invoice, packing list and any permits. We act as your customs agent in Timor-Leste under the declaration you authorise. Duties, taxes and penalties resulting from incorrect declarations are payable by you.`],
      ["Liability", `Our liability for loss or damage is limited in line with the applicable international conventions for sea, air and road carriage unless cargo insurance is purchased with the shipment.`],
      ["Payment", `Invoices are payable by the due date shown. Cargo may be held until outstanding invoices are settled. Storage charges apply after the free time shown on the schedule.`],
      ["Contact", `Questions about these terms: ${COMPANY.email}, ${COMPANY.phone}.`],
    ],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PAGES[slug]?.title ?? "Legal" };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();

  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>{page.title}</h1>
        <p>Last updated {page.updated}.</p>
      </section>
      <section className="section tight">
        <article className="rail article">
          <div className="body">
            {page.sections.map(([h, b]) => (
              <div key={h}>
                <h2>{h}</h2>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </PublicShell>
  );
}
