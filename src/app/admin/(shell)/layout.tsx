import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import "../admin.css";
import { AdminShell } from "@/components/admin/AdminShell";
import { DatabaseSetup } from "@/components/admin/DatabaseSetup";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { getCurrentUser } from "@/lib/current-user";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Vora Cargo Admin" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Cheap cookie check first so a signed-out visitor never hits the database.
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/admin/login");

  // Probe the database once. If it is missing / unreachable, show a setup screen
  // instead of letting every admin page crash with a 500.
  let dbError: string | null = null;
  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  let newCount = 0;
  let messageCount = 0;
  let recent: { id: number; company: string; origin: string; destination: string }[] = [];

  try {
    user = await getCurrentUser();
    if (!user) {
      // Session is valid but the user was deleted/deactivated → sign out.
      redirect("/admin/login?signedout=1");
    }
    if (hasPermission(user.permissions, "quotes")) {
      [newCount, recent] = await Promise.all([
        prisma.quoteRequest.count({ where: { status: "NEW" } }),
        prisma.quoteRequest.findMany({
          orderBy: { createdAt: "desc" },
          take: 4,
          select: { id: true, company: true, origin: true, destination: true },
        }),
      ]);
    }
    if (hasPermission(user.permissions, "messages")) {
      messageCount = await prisma.contactMessage.count({ where: { handled: false } });
    }
  } catch (err) {
    // redirect() throws a special error that must propagate.
    if (err && typeof err === "object" && "digest" in err && String(err.digest).startsWith("NEXT_REDIRECT")) throw err;
    dbError = err instanceof Error ? err.message : String(err);
  }

  return (
    <AdminShell
      user={user ? { name: user.name, email: user.email, role: user.roleName } : { name: session.u, email: session.u, role: "" }}
      permissions={user?.permissions ?? []}
      newCount={newCount}
      messageCount={messageCount}
      recent={recent.map((r) => ({ id: r.id, label: `${r.company} · ${r.origin} → ${r.destination}` }))}
    >
      {dbError ? <DatabaseSetup error={dbError} /> : children}
    </AdminShell>
  );
}
