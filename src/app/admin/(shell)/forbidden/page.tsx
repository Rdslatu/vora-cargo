import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { permissionLabel } from "@/lib/permissions";

export const metadata: Metadata = { title: "No access" };

export default async function ForbiddenPage({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  return (
    <div className="a-card plain" style={{ maxWidth: 560, margin: "60px auto" }}>
      <div className="card-body" style={{ textAlign: "center", display: "grid", gap: 10, justifyItems: "center", padding: 32 }}>
        <Lock size={28} style={{ color: "#8a8a8a" }} />
        <h1>You don&rsquo;t have access to this page</h1>
        <p style={{ color: "#616161" }}>
          {need ? (
            <>
              Your role doesn&rsquo;t include <strong>{permissionLabel(need)}</strong>. Ask an administrator to update
              your role in Settings → Roles.
            </>
          ) : (
            "Ask an administrator to update your role."
          )}
        </p>
        <Link className="a-btn" href="/admin">
          Back to home
        </Link>
      </div>
    </div>
  );
}
