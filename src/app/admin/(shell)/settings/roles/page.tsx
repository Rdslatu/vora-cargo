import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { parsePermissions, permissionLabel } from "@/lib/permissions";
import { RoleForm } from "@/components/admin/RoleForm";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requirePermission("roles");
  const { deleted } = await searchParams;

  const roles = await prisma.role.findMany({
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    include: { _count: { select: { users: true } } },
  });

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/settings" aria-label="Back to settings">
            <ArrowLeft size={15} />
          </Link>
          <h1>Roles</h1>
        </div>
        <span className="meta">
          {roles.length} role{roles.length === 1 ? "" : "s"}
        </span>
      </div>

      {deleted && <div className="a-flash">Role deleted.</div>}

      <div className="a-detail">
        <div className="col">
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Page access</th>
                  <th className="num">Users</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => {
                  const perms = parsePermissions(r.permissions);
                  return (
                    <tr key={r.id}>
                      <td className="ref" style={{ verticalAlign: "top" }}>
                        <Link href={`/admin/settings/roles/${r.id}`}>{r.name}</Link>
                        {r.isSystem && <span className="a-badge service" style={{ marginLeft: 6 }}>system</span>}
                        {r.description && <div className="muted">{r.description}</div>}
                      </td>
                      <td>
                        <div className="a-perm-chips">
                          {perms.map((p) => (
                            <span key={p} className="a-badge service">
                              {permissionLabel(p)}
                            </span>
                          ))}
                          {perms.length === 0 && <span className="muted">No access</span>}
                        </div>
                      </td>
                      <td className="num">{r._count.users}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>New role</h2>
            </div>
            <div className="card-body">
              <RoleForm />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
