"use client";

import { useActionState, useState } from "react";
import { saveArticleAction, type ActionState } from "@/app/admin/actions";

export const ARTICLE_IMAGES = [
  ["", "No image"],
  ["/images/hero-ship.jpg", "Container ship arriving at Dili"],
  ["/images/sea-freight.jpg", "Sea freight at the port"],
  ["/images/air-freight.jpg", "Air freight loading"],
  ["/images/road.jpg", "Road transport"],
  ["/images/customs.jpg", "Customs clearance"],
  ["/images/warehouse.jpg", "Warehouse in Dili"],
  ["/images/project-cargo.jpg", "Project cargo lift"],
  ["/images/team.jpg", "The Vora Cargo team"],
  ["/images/delivery.jpg", "Delivery driver"],
  ["/images/customer.jpg", "Customer receiving a delivery"],
] as const;

export type ArticleValues = {
  id?: number;
  type?: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  body?: string;
  image?: string | null;
  published?: boolean;
  pinned?: boolean;
  publishedAt?: string;
};

export function ArticleForm({ values = {} }: { values?: ArticleValues }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveArticleAction.bind(null, values.id ?? null), undefined);
  const [type, setType] = useState(values.type ?? "NEWS");
  const inp = { className: "a-input", style: { width: "100%" } as React.CSSProperties };
  return (
    <form className="a-form" action={action}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}
      <div className="a-kv" style={{ gap: 10 }}>
        <div>
          <label htmlFor="ar-type">Type</label>
          <select id="ar-type" name="type" className="a-select" style={{ width: "100%" }} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="NEWS">Company news</option>
            <option value="SERVICE_UPDATE">Service update</option>
            <option value="GUIDE">Guide</option>
          </select>
        </div>
        <div>
          <label htmlFor="ar-date">Publish date</label>
          <input id="ar-date" name="publishedAt" type="date" {...inp} defaultValue={values.publishedAt ?? ""} />
        </div>
        <div className="wide">
          <label htmlFor="ar-title">Title</label>
          <input id="ar-title" name="title" {...inp} required maxLength={200} defaultValue={values.title ?? ""} />
        </div>
        <div>
          <label htmlFor="ar-slug">URL slug (optional)</label>
          <input id="ar-slug" name="slug" {...inp} maxLength={120} defaultValue={values.slug ?? ""} placeholder="made from the title if empty" />
        </div>
        <div>
          <label htmlFor="ar-image">Image</label>
          <select id="ar-image" name="image" className="a-select" style={{ width: "100%" }} defaultValue={values.image ?? ""}>
            {ARTICLE_IMAGES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="wide">
          <label htmlFor="ar-excerpt">Summary (shown in lists and the update bar)</label>
          <input id="ar-excerpt" name="excerpt" {...inp} required maxLength={300} defaultValue={values.excerpt ?? ""} />
        </div>
        <div className="wide">
          <label htmlFor="ar-body">Body — blank line between paragraphs, start a line with “## ” for a heading</label>
          <textarea id="ar-body" name="body" className="a-textarea" rows={14} required defaultValue={values.body ?? ""} />
        </div>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", color: "#303030", fontWeight: 500 }}>
        <input type="checkbox" name="published" defaultChecked={values.published ?? true} /> Published (visible on the site)
      </label>
      {type === "SERVICE_UPDATE" && (
        <label style={{ display: "flex", gap: 8, alignItems: "center", color: "#303030", fontWeight: 500 }}>
          <input type="checkbox" name="pinned" defaultChecked={values.pinned ?? false} /> Show in the service-update bar on the home page
        </label>
      )}
      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : values.id ? "Save article" : "Create article"}
        </button>
      </div>
    </form>
  );
}
