import type { Metadata } from "next";
import Link from "next/link";
import { Check, MessageSquare, RotateCcw } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDateTime, timeAgo } from "@/lib/format";
import { setMessageHandledAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requirePermission("messages");
  const { filter } = await searchParams;
  const showHandled = filter === "handled";
  const messages = await prisma.contactMessage.findMany({ where: { handled: showHandled }, orderBy: { createdAt: "desc" }, take: 100, include: { customer: { select: { id: true, company: true } } } });
  const open = await prisma.contactMessage.count({ where: { handled: false } });

  return (
    <>
      <div className="a-page-head">
        <h1>Messages</h1>
        <span className="meta">{open} open</span>
      </div>
      <div className="a-table-wrap">
        <div className="a-toolbar">
          <nav className="a-tabs">
            <Link href="/admin/messages" className={!showHandled ? "active" : ""}>
              Open ({open})
            </Link>
            <Link href="/admin/messages?filter=handled" className={showHandled ? "active" : ""}>
              Handled
            </Link>
          </nav>
        </div>
        {messages.length === 0 ? (
          <div className="a-empty">
            <MessageSquare size={28} style={{ margin: "0 auto 8px", color: "#8a8a8a" }} />
            <strong>{showHandled ? "No handled messages" : "Inbox is clear"}</strong>Messages from the contact form appear here.
          </div>
        ) : (
          <ul className="a-events" style={{ padding: 12 }}>
            {messages.map((m) => (
              <li key={m.id} style={{ gridTemplateColumns: "1fr auto", alignItems: "start" }}>
                <div>
                  <strong>
                    {m.name}
                    {m.company ? ` · ${m.company}` : ""} <span className="a-badge service">{m.topic}</span>
                    {m.reference && <span className="a-badge QUOTED" style={{ marginLeft: 4 }}>{m.reference}</span>}
                  </strong>
                  <small>
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: your message to Vora Cargo${m.reference ? ` (${m.reference})` : ""}`)}`} style={{ color: "#00527c" }}>
                      {m.email}
                    </a>
                    {m.phone ? ` · ${m.phone}` : ""} · {formatDateTime(m.createdAt)} ({timeAgo(m.createdAt)})
                    {m.customer && (
                      <>
                        {" · "}
                        <Link href={`/admin/customers/${m.customer.id}`} style={{ color: "#00527c" }}>
                          customer account
                        </Link>
                      </>
                    )}
                  </small>
                  <p style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{m.message}</p>
                </div>
                <form action={setMessageHandledAction.bind(null, m.id, !m.handled)}>
                  <button className="a-btn sm" type="submit" style={{ color: "#303030" }}>
                    {m.handled ? (
                      <>
                        <RotateCcw size={13} /> Reopen
                      </>
                    ) : (
                      <>
                        <Check size={13} /> Mark handled
                      </>
                    )}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
