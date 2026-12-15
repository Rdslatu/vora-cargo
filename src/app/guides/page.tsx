import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/PublicShell";
import { ArticleList } from "@/components/ArticleList";
import { CtaPair } from "@/components/CtaPair";

export const metadata: Metadata = { title: "Guides", description: "Short guides on customs paperwork, Incoterms and choosing sea or air." };
export const dynamic = "force-dynamic";

export default async function GuidesPage() {
  const articles = await prisma.article.findMany({ where: { published: true, type: "GUIDE" }, orderBy: { publishedAt: "desc" } }).catch(() => []);
  return (
    <PublicShell>
      <section className="rail page-intro">
        <h1>Guides</h1>
        <p>Short, practical explainers on importing into Timor-Leste: customs paperwork, Incoterms and choosing sea or air.</p>
      </section>
      <section className="section tight">
        <div className="rail">
          <ArticleList articles={articles} emptyText="Guides are published from the admin under News & guides." />
        </div>
      </section>
      <CtaPair />
    </PublicShell>
  );
}
