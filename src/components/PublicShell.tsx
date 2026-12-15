import { prisma } from "@/lib/prisma";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { UpdateBar } from "./UpdateBar";

/**
 * Server wrapper for every public page: header (with customer state) + footer.
 * Pages pass `overHero` when their first section is a photo hero under the header.
 */
export async function PublicShell({ children, overHero = false }: { children: React.ReactNode; overHero?: boolean }) {
  const customer = await getCurrentCustomer().catch(() => null);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader overHero={overHero} customer={customer ? { name: customer.name } : null} />
      <main id="main-content">{children}</main>
      <SiteFooter />
    </>
  );
}

/** The pinned service update (from News & guides in the admin), shown under the home hero. */
export async function ServiceUpdateBar() {
  const update = await prisma.article
    .findFirst({ where: { type: "SERVICE_UPDATE", published: true, pinned: true }, orderBy: { publishedAt: "desc" }, select: { title: true, slug: true } })
    .catch(() => null);
  if (!update) return null;
  return <UpdateBar title={update.title} href={`/news/${update.slug}`} />;
}
