import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { toDateInput } from "@/lib/format";
import { articleHref } from "@/components/ArticleList";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { deleteArticleAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Article" };

export default async function ArticleAdminPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePermission("content");
  const { id: idParam } = await params;
  const { created } = await searchParams;
  const isNew = idParam === "new";
  const id = Number(idParam);
  if (!isNew && !Number.isInteger(id)) notFound();
  const a = isNew ? null : await prisma.article.findUnique({ where: { id } });
  if (!isNew && !a) notFound();

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/content" aria-label="Back">
            <ArrowLeft size={15} />
          </Link>
          <h1>{a ? a.title : "New article"}</h1>
        </div>
        {a && (
          <a className="a-btn sm" href={articleHref(a)} target="_blank" rel="noreferrer">
            <ExternalLink size={13} /> View on site
          </a>
        )}
      </div>
      {created && <div className="a-flash">Article created.</div>}
      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-body">
              <ArticleForm
                values={
                  a
                    ? { id: a.id, type: a.type, title: a.title, slug: a.slug, excerpt: a.excerpt, body: a.body, image: a.image, published: a.published, pinned: a.pinned, publishedAt: toDateInput(a.publishedAt) }
                    : { publishedAt: toDateInput(new Date()) }
                }
              />
            </div>
          </section>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Tips</h2>
            </div>
            <div className="card-body" style={{ color: "#616161", display: "grid", gap: 8 }}>
              <p>
                <strong>Service updates</strong> are short advisories (cut-off changes, holidays). Tick “show in the banner” to pin one under the home-page hero — only one can be pinned at a time.
              </p>
              <p>
                <strong>Guides</strong> appear at /guides and are linked from the home page (“Learn the basics”).
              </p>
              <p>
                <strong>Company news</strong> appears at /news and in the home-page news section (latest three of any type).
              </p>
            </div>
          </section>
          {a && (
            <form action={deleteArticleAction.bind(null, a.id)}>
              <DeleteButton label="Delete article" />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
