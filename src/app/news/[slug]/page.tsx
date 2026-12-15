import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { PublicShell } from "@/components/PublicShell";
import { ARTICLE_TYPE_LABEL, ArticleBody } from "@/components/ArticleList";
import { CtaPair } from "@/components/CtaPair";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await prisma.article.findUnique({ where: { slug } }).catch(() => null);
  return { title: a?.title ?? "Article", description: a?.excerpt };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await prisma.article.findUnique({ where: { slug } }).catch(() => null);
  if (!a || !a.published) notFound();
  const isGuide = a.type === "GUIDE";

  return (
    <PublicShell>
      <section className="section tight">
        <article className="rail article">
          <Link className="link-arrow" href={isGuide ? "/guides" : "/news"} style={{ marginBottom: 20 }}>
            <ArrowLeft size={16} /> {isGuide ? "All guides" : "All news"}
          </Link>
          <p className="meta" style={{ marginTop: 16 }}>
            {ARTICLE_TYPE_LABEL[a.type]}, {formatDate(a.publishedAt)}
          </p>
          <h1>{a.title}</h1>
          <p className="excerpt">{a.excerpt}</p>
          {a.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.image} alt="" />
          )}
          <ArticleBody body={a.body} />
        </article>
      </section>
      <CtaPair />
    </PublicShell>
  );
}
