"use client";

import { useActionState, useState } from "react";
import { createRoleAction, updateRoleAction, type ActionState } from "@/app/admin/actions";
import { PERMISSIONS, type PermissionKey } from "@/lib/permissions";

export function RoleForm({
  role,
}: {
  role?: { id: number; name: string; description: string | null; permissions: PermissionKey[]; isSystem: boolean };
}) {
  const action = role ? updateRoleAction.bind(null, role.id) : createRoleAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, undefined);
  const [checked, setChecked] = useState<Set<string>>(new Set(role?.permissions ?? ["dashboard", "quotes"]));

  const locked = role?.isSystem ?? false;
  const groups = Array.from(new Set(PERMISSIONS.map((p) => p.group)));

  function toggle(key: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      // "Quotes — manage" needs the Quotes page.
      if (key === "quotes" && !next.has("quotes")) next.delete("quotes.manage");
      if (key === "quotes.manage" && next.has("quotes.manage")) next.add("quotes");
      // Users/Roles live under Settings.
      if ((key === "users" || key === "roles") && next.has(key)) next.add("settings");
      if (key === "settings" && !next.has("settings")) {
        next.delete("users");
        next.delete("roles");
      }
      return next;
    });
  }

  function setAll(on: boolean) {
    setChecked(on ? new Set(PERMISSIONS.map((p) => p.key)) : new Set());
  }

  return (
    <form className="a-form" action={formAction}>
      {state?.error && <div className="a-flash error" style={{ marginBottom: 4 }}>{state.error}</div>}
      {state?.ok && <div className="a-flash" style={{ marginBottom: 4 }}>{state.ok}</div>}

      <div className="a-kv" style={{ gap: 12 }}>
        <div>
          <label htmlFor="name">Role name</label>
          <input id="name" name="name" className="a-input" style={{ width: "100%" }} required maxLength={60} defaultValue={role?.name ?? ""} placeholder="e.g. Dispatcher" />
        </div>
        <div>
          <label htmlFor="description">Description</label>
          <input id="description" name="description" className="a-input" style={{ width: "100%" }} maxLength={200} defaultValue={role?.description ?? ""} placeholder="What this role is for" />
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
        <label style={{ fontSize: 13, color: "#303030" }}>Page access</label>
        {!locked && (
          <span style={{ display: "flex", gap: 6 }}>
            <button className="a-btn sm" type="button" onClick={() => setAll(true)}>
              Select all
            </button>
            <button className="a-btn sm" type="button" onClick={() => setAll(false)}>
              Clear
            </button>
          </span>
        )}
      </div>

      {locked && (
        <p style={{ color: "#616161", margin: 0 }}>
          This is the built-in Administrator role. It always has access to every page so nobody can be locked out.
        </p>
      )}

      <div className="a-perms">
        {groups.map((group) => (
          <fieldset key={group} className="a-perm-group">
            <legend>{group}</legend>
            {PERMISSIONS.filter((p) => p.group === group).map((p) => {
              const on = locked || checked.has(p.key);
              return (
                <label key={p.key} className={`a-perm ${on ? "on" : ""}`}>
                  <input
                    type="checkbox"
                    name="permissions"
                    value={p.key}
                    checked={on}
                    disabled={locked}
                    onChange={() => toggle(p.key)}
                  />
                  <span>
                    <strong>{p.label}</strong>
                    <small>{p.description}</small>
                  </span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
      {/* Disabled checkboxes aren't submitted; send the full set for the system role. */}
      {locked && PERMISSIONS.map((p) => <input key={p.key} type="hidden" name="permissions" value={p.key} />)}

      <div className="row">
        <button className="a-btn primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : role ? "Save role" : "Create role"}
        </button>
      </div>
    </form>
  );
}
