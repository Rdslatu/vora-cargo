import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { parsePermissions } from "@/lib/permissions";
import { RoleForm } from "@/components/admin/RoleForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { deleteRoleAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Edit role" };

export default async function EditRolePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; error?: string }>;
}) {
  await requirePermission("roles");
  const { id: idParam } = await params;
  const { created, error } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const role = await prisma.role.findUnique({
    where: { id },
    include: { users: { select: { id: true, name: true, email: true }, orderBy: { name: "asc" } } },
  });
  if (!role) notFound();

  const remove = deleteRoleAction.bind(null, role.id);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/settings/roles" aria-label="Back to roles">
            <ArrowLeft size={15} />
          </Link>
          <h1>{role.name}</h1>
          {role.isSystem && <span className="a-badge service">system</span>}
        </div>
        <span className="meta">
          {role.users.length} user{role.users.length === 1 ? "" : "s"}
        </span>
      </div>

      {created && <div className="a-flash">Role created.</div>}
      {error === "inuse" && <div className="a-flash error">Move its users to another role before deleting.</div>}
      {error === "system" && <div className="a-flash error">The Administrator role can&rsquo;t be deleted.</div>}

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Role &amp; page access</h2>
            </div>
            <div className="card-body">
              <RoleForm
                role={{
                  id: role.id,
                  name: role.name,
                  description: role.description,
                  permissions: parsePermissions(role.permissions),
                  isSystem: role.isSystem,
                }}
              />
            </div>
          </section>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Users with this role</h2>
            </div>
            <div className="card-body">
              {role.users.length === 0 ? (
                <p style={{ color: "#616161" }}>No users yet.</p>
              ) : (
                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 8 }}>
                  {role.users.map((u) => (
                    <li key={u.id}>
                      <Link href={`/admin/settings/users/${u.id}`} style={{ fontWeight: 600 }}>
                        {u.name}
                      </Link>
                      <div className="muted" style={{ color: "#616161", fontSize: 12 }}>
                        {u.email}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          {!role.isSystem && role.users.length === 0 && (
            <form action={remove}>
              <DeleteButton label="Delete role" />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
