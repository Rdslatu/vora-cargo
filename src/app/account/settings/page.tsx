import type { Metadata } from "next";
import { requireCustomer } from "@/lib/customer-auth";
import { COMPANY } from "@/lib/site";
import { PortalShell } from "@/components/PortalShell";
import { PasswordForm, ProfileForm } from "@/components/AccountSettingsForms";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const me = await requireCustomer("/account/settings");
  return (
    <PortalShell customer={me} title="Your account" subtitle={me.email}>
      <div className="wizard">
        <div className="wizard-panel">
          <h2>Your details</h2>
          <ProfileForm customer={me} />
          <h2 style={{ marginTop: 40 }}>Password</h2>
          <PasswordForm />
        </div>
        <aside>
          <div className="side-card" style={{ marginTop: 0 }}>
            <h3>{me.verified ? "Verified account" : "Verification pending"}</h3>
            <p>
              {me.verified
                ? "Your account is verified: you see confirmed prices as soon as our team enters them, and can book online."
                : "Our team verifies new business accounts within one working day. You can request quotes and track shipments in the meantime."}
            </p>
          </div>
          <div className="side-card">
            <h3>Close your account</h3>
            <p>Email {COMPANY.supportEmail} from your account email and we&rsquo;ll close it and remove your data.</p>
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}
