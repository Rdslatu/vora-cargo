"use client";

import { useActionState } from "react";
import { createUserAction, updateUserAction, type ActionState } from "@/app/admin/actions";

type Role = { id: number; name: string };

export function UserForm({
  roles,
  user,
  isSelf = false,
}: {
  roles: Role[];
  user?: { id: number; name: string; email: string; roleId: number; active: boolean };
  isSelf?: boolean;
}) {
  const action = user ? updateUserAction.bind(null, user.id) : createUserAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, undefined);

  return (
    <form className="a-form" action={formAction}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}

      <div className="a-kv" style={{ gap: 12 }}>
        <div>
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" className="a-input" style={{ width: "100%" }} required maxLength={120} defaultValue={user?.name ?? ""} />
        </div>
        <div>
          <label htmlFor="email">Email (used to sign in)</label>
          <input id="email" name="email" type="email" className="a-input" style={{ width: "100%" }} required defaultValue={user?.email ?? ""} />
        </div>
        <div>
          <label htmlFor="roleId">Role</label>
          <select id="roleId" name="roleId" className="a-select" style={{ width: "100%" }} defaultValue={user?.roleId ?? roles[0]?.id} disabled={isSelf}>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {isSelf && <input type="hidden" name="roleId" value={user?.roleId} />}
        </div>
        <div>
          <label htmlFor="password">{user ? "New password (leave blank to keep)" : "Password"}</label>
          <input
            id="password"
            name="password"
            type="password"
            className="a-input"
            style={{ width: "100%" }}
            autoComplete="new-password"
            minLength={user ? undefined : 8}
            required={!user}
            placeholder={user ? "••••••••" : "At least 8 characters"}
          />
        </div>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500, color: "#303030" }}>
        <input type="checkbox" name="active" defaultChecked={user ? user.active : true} disabled={isSelf} />
        Active — user can sign in
        {isSelf && <input type="hidden" name="active" value="on" />}
      </label>

      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : user ? "Save changes" : "Create user"}
        </button>
      </div>
    </form>
  );
}
