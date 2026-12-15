import type { Metadata } from "next";
import Link from "next/link";
import { Newspaper, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDate } from "@/lib/format";
import { ARTICLE_TYPE_LABEL, articleHref } from "@/components/ArticleList";

export const metadata: Metadata = { title: "News & guides" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ deleted?: string; type?: string }> }) {
  await requirePermission("content");
  const { deleted, type } = await searchParams;
  const articles = await prisma.article.findMany({
    where: type && ["NEWS", "SERVICE_UPDATE", "GUIDE"].includes(type) ? { type: type as "NEWS" | "SERVICE_UPDATE" | "GUIDE" } : {},
    orderBy: { publishedAt: "desc" },
  });

  return (
    <>
      <div className="a-page-head">
        <h1>News &amp; guides</h1>
        <Link className="a-btn primary" href="/admin/content/new">
          <Plus size={14} /> New article
        </Link>
      </div>
      {deleted && <div className="a-flash">Article deleted.</div>}
      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs">
            <Link href="/admin/content" className={!type ? "active" : ""}>
              All
            </Link>
            <Link href="/admin/content?type=NEWS" className={type === "NEWS" ? "active" : ""}>
              Company news
            </Link>
            <Link href="/admin/content?type=SERVICE_UPDATE" className={type === "SERVICE_UPDATE" ? "active" : ""}>
              Service updates
            </Link>
            <Link href="/admin/content?type=GUIDE" className={type === "GUIDE" ? "active" : ""}>
              Guides
            </Link>
          </nav>
        </div>
        {articles.length === 0 ? (
          <div className="a-empty">
            <Newspaper size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>No articles yet</strong>Service updates show in the banner on the home page; news and guides get their own pages.
          </div>
        ) : (
          <table className="a-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th className="hide-sm">Published</th>
                <th className="hide-sm">Link</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id}>
                  <td className="ref">
                    <Link href={`/admin/content/${a.id}`}>{a.title}</Link>
                    <div className="muted">{a.excerpt}</div>
                  </td>
                  <td>
                    <span className="a-badge service">{ARTICLE_TYPE_LABEL[a.type]}</span>
                  </td>
                  <td>
                    {a.published ? <span className="a-badge BOOKED">Published</span> : <span className="a-badge CLOSED">Draft</span>}
                    {a.pinned && <span className="a-badge REVIEWING" style={{ marginLeft: 4 }}>In banner</span>}
                  </td>
                  <td className="hide-sm muted">{formatDate(a.publishedAt)}</td>
                  <td className="hide-sm">
                    <a href={articleHref(a)} target="_blank" rel="noreferrer" style={{ color: "#00527c" }}>
                      /{a.slug}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
