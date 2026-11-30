import type { Metadata } from "next";
import "../admin.css";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; signedout?: string }>;
}) {
  const { next, signedout } = await searchParams;
  return (
    <div className="admin">
      <LoginForm next={next ?? "/admin"} signedOut={Boolean(signedout)} />
    </div>
  );
}
