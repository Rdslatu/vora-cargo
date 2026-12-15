import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronRight, Newspaper, ShieldCheck, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { STATUS_OPTIONS, MODE_OPTIONS } from "@/lib/validation";
import { StatusBadge, ServiceBadge } from "@/components/admin/StatusBadge";

export const metadata: Metadata = { title: "Settings" };

function maskDbUrl(url?: string) {
  if (!url) return "not set";
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.username ? `${u.username}:••••@` : ""}${u.host}${u.pathname}`;
  } catch {
    return "set (unparseable)";
  }
}

export default async function SettingsPage() {
  const me = await requirePermission("settings");

  const [total, userCount, roleCount] = await Promise.all([
    prisma.quoteRequest.count(),
    prisma.user.count(),
    prisma.role.count(),
  ]);

  const canUsers = hasPermission(me.permissions, "users");
  const canRoles = hasPermission(me.permissions, "roles");

  return (
    <>
      <div className="a-page-head">
        <h1>Settings</h1>
      </div>
      <div className="a-detail">
        <div className="col">
          {(canUsers || canRoles) && (
            <section className="a-card plain">
              <div className="card-head">
                <h2>Team &amp; access</h2>
              </div>
              <div className="card-body a-settings-links">
                {canUsers && (
                  <Link href="/admin/settings/users">
                    <Users size={18} />
                    <span>
                      <strong>Users</strong>
                      <small>
                        {userCount} account{userCount === 1 ? "" : "s"} — add teammates, reset passwords, deactivate
                      </small>
                    </span>
                    <ChevronRight size={16} className="chev" />
                  </Link>
                )}
                {canRoles && (
                  <Link href="/admin/settings/roles">
                    <ShieldCheck size={18} />
                    <span>
                      <strong>Roles</strong>
                      <small>
                        {roleCount} role{roleCount === 1 ? "" : "s"} — choose which pages each role can open
                      </small>
                    </span>
                    <ChevronRight size={16} className="chev" />
                  </Link>
                )}
              </div>
            </section>
          )}

          <section className="a-card plain">
            <div className="card-head">
              <h2>Site content</h2>
            </div>
            <div className="card-body a-settings-links">
              <Link href="/admin/schedules">
                <CalendarDays size={18} />
                <span>
                  <strong>Schedules</strong>
                  <small>Routes shown at /schedules and on the home page</small>
                </span>
                <ChevronRight size={16} className="chev" />
              </Link>
              <Link href="/admin/content">
                <Newspaper size={18} />
                <span>
                  <strong>News, service updates &amp; guides</strong>
                  <small>Articles and the home-page update banner</small>
                </span>
                <ChevronRight size={16} className="chev" />
              </Link>
              <span style={{ color: "#616161", fontSize: 12, padding: "4px 2px" }}>
                Company details (address, phone, WhatsApp, stats, services copy) are in <code>src/lib/site.ts</code>.
              </span>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Database</h2>
              <span className="a-badge BOOKED">Connected</span>
            </div>
            <div className="card-body">
              <dl className="a-kv">
                <div>
                  <dt>Provider</dt>
                  <dd>MySQL via Prisma</dd>
                </div>
                <div>
                  <dt>Connection</dt>
                  <dd style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{maskDbUrl(process.env.DATABASE_URL)}</dd>
                </div>
                <div>
                  <dt>Stored requests</dt>
                  <dd>{total}</dd>
                </div>
                <div>
                  <dt>Environment</dt>
                  <dd>{process.env.NODE_ENV}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Pipeline stages</h2>
            </div>
            <div className="card-body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {STATUS_OPTIONS.map((s) => (
                <StatusBadge key={s.value} status={s.value} />
              ))}
            </div>
          </section>

          <section className="a-card plain">
            <div className="card-head">
              <h2>Transport modes on the quote form</h2>
            </div>
            <div className="card-body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {MODE_OPTIONS.map((m) => (
                <ServiceBadge key={m.value} service={m.value} />
              ))}
            </div>
          </section>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Your account</h2>
            </div>
            <div className="card-body">
              <dl className="a-kv" style={{ gridTemplateColumns: "1fr" }}>
                <div>
                  <dt>Signed in as</dt>
                  <dd>
                    {me.name}
                    <div style={{ color: "#616161", fontWeight: 400 }}>{me.email}</div>
                  </dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{me.roleName}</dd>
                </div>
              </dl>
            </div>
          </section>
          <section className="a-card plain">
            <div className="card-head">
              <h2>Site</h2>
            </div>
            <div className="card-body">
              <p>
                Public URL:{" "}
                <a href={process.env.NEXT_PUBLIC_SITE_URL || "/"} target="_blank" rel="noreferrer">
                  {process.env.NEXT_PUBLIC_SITE_URL || "not set"}
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
