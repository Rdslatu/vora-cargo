import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/PublicShell";
import { ArticleList } from "@/components/ArticleList";
import { CtaPair } from "@/components/CtaPair";

export const metadata: Metadata = { title: "News and service updates" };
export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const articles = await prisma.article
    .findMany({ where: { published: true, type: { in: ["NEWS", "SERVICE_UPDATE"] } }, orderBy: { publishedAt: "desc" } })
    .catch(() => []);
  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>News and service updates</h1>
        <p>Schedule changes, holiday cut-offs, new routes and company news.</p>
      </section>
      <section className="section tight">
        <div className="rail">
          <ArticleList articles={articles} emptyText="News and service updates are published from the admin." />
        </div>
      </section>
      <CtaPair />
    </PublicShell>
  );
}
