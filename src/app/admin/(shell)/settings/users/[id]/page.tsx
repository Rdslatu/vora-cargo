import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { UserForm } from "@/components/admin/UserForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { deleteUserAction } from "@/app/admin/actions";

export const metadata: Metadata = { title: "Edit user" };

export default async function EditUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const me = await requirePermission("users");
  const { id: idParam } = await params;
  const { error } = await searchParams;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!user) notFound();

  const isSelf = user.id === me.id;
  const remove = deleteUserAction.bind(null, user.id);

  return (
    <>
      <div className="a-page-head">
        <div className="crumbs">
          <Link href="/admin/settings/users" aria-label="Back to users">
            <ArrowLeft size={15} />
          </Link>
          <h1>{user.name}</h1>
          <span className={`a-badge ${user.active ? "BOOKED" : "CLOSED"}`}>{user.active ? "Active" : "Inactive"}</span>
        </div>
        <span className="meta">Created {formatDateTime(user.createdAt)}</span>
      </div>

      {error === "self" && <div className="a-flash error">You can&rsquo;t delete your own account.</div>}

      <div className="a-detail">
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Account</h2>
            </div>
            <div className="card-body">
              <UserForm roles={roles} user={user} isSelf={isSelf} />
            </div>
          </section>
        </div>
        <div className="col">
          <section className="a-card plain">
            <div className="card-head">
              <h2>Details</h2>
            </div>
            <div className="card-body">
              <dl className="a-kv" style={{ gridTemplateColumns: "1fr" }}>
                <div>
                  <dt>Role</dt>
                  <dd>
                    <Link href={`/admin/settings/roles/${user.roleId}`} style={{ color: "#00527c" }}>
                      {user.role.name}
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt>Last sign-in</dt>
                  <dd>{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}</dd>
                </div>
              </dl>
            </div>
          </section>
          {!isSelf && (
            <form action={remove}>
              <DeleteButton label="Delete user" />
            </form>
          )}
        </div>
      </div>
    </>
  );
}
