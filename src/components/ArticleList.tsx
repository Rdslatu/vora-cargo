import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Article } from "@prisma/client";
import { formatDate } from "@/lib/format";

export const ARTICLE_TYPE_LABEL: Record<string, string> = { NEWS: "Company news", SERVICE_UPDATE: "Service update", GUIDE: "Guide" };

export function articleHref(a: Pick<Article, "type" | "slug">) {
  return `/${a.type === "GUIDE" ? "guides" : "news"}/${a.slug}`;
}

export function ArticleList({ articles, emptyText }: { articles: Article[]; emptyText: string }) {
  if (articles.length === 0) {
    return (
      <div className="empty">
        <strong>Nothing here yet</strong>
        {emptyText}
      </div>
    );
  }
  return (
    <div className="grid-3">
      {articles.map((a) => (
        <article key={a.id} className="news-card" style={{ border: "1px solid #e6e6e6" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.image ?? "/images/hero-ship.jpg"} alt="" loading="lazy" />
          <div className="body">
            <small>
              {ARTICLE_TYPE_LABEL[a.type] ?? a.type}, {formatDate(a.publishedAt)}
            </small>
            <h3>{a.title}</h3>
            <p className="muted" style={{ fontSize: 15 }}>
              {a.excerpt}
            </p>
            <Link className="link-arrow" href={articleHref(a)}>
              Read more <ArrowRight size={18} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export function ArticleBody({ body }: { body: string }) {
  // Plain text: blank line = new paragraph; a line starting with "## " = heading.
  const blocks = body.split(/\n\s*\n/);
  return (
    <div className="body">
      {blocks.map((b, i) =>
        b.trim().startsWith("## ") ? <h2 key={i}>{b.trim().slice(3)}</h2> : <p key={i}>{b.trim()}</p>,
      )}
    </div>
  );
}
