import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDateTime, timeAgo } from "@/lib/format";
import { UserForm } from "@/components/admin/UserForm";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; deleted?: string }>;
}) {
  const me = await requirePermission("users");
  const { created, deleted } = await searchParams;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/settings" aria-label="Back to settings">
            <ArrowLeft size={15} />
          </Link>
          <h1>Users</h1>
        </div>
        <span className="meta">
          {users.length} account{users.length === 1 ? "" : "s"}
        </span>
      </div>

      {created && <div className="a-flash">User created.</div>}
      {deleted && <div className="a-flash">User deleted.</div>}

      <div className="a-detail">
        <div className="col">
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="hide-sm">Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="ref">
                      <Link href={`/admin/settings/users/${u.id}`}>{u.name}</Link>
                      {u.id === me.id && <span className="a-badge service" style={{ marginLeft: 6 }}>you</span>}
                      <div className="muted">{u.email}</div>
                    </td>
                    <td>{u.role.name}</td>
                    <td>
                      <span className={`a-badge ${u.active ? "BOOKED" : "CLOSED"}`}>{u.active ? "Active" : "Inactive"}</span>
                    </td>
                    <td className="hide-sm muted" title={u.lastLoginAt ? formatDateTime(u.lastLoginAt) : ""}>
                      {u.lastLoginAt ? timeAgo(u.lastLoginAt) : "Never"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Add user</h2>
            </div>
            <div className="card-body">
              <UserForm roles={roles} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
