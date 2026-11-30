/**
 * Every admin page / capability that a role can be granted.
 * Keys are stored in `roles.permissions` (JSON array of strings).
 */
export const PERMISSIONS = [
  { key: "dashboard", label: "Home dashboard", group: "Pages", href: "/admin", description: "Stats, greeting and recent requests." },
  { key: "quotes", label: "Quotes", group: "Pages", href: "/admin/quotes", description: "View the quote list and request details." },
  { key: "quotes.manage", label: "Quotes — manage", group: "Actions", description: "Update status, write internal notes and delete requests." },
  { key: "shipments", label: "Shipments", group: "Pages", href: "/admin/shipments", description: "View shipments, tracking numbers and tracking history." },
  { key: "shipments.manage", label: "Shipments — manage", group: "Actions", description: "Create shipments, add tracking events, edit and delete." },
  { key: "customers", label: "Customers", group: "Pages", href: "/admin/customers", description: "Customer list built from quote requests." },
  { key: "settings", label: "Settings", group: "Pages", href: "/admin/settings", description: "Database status, pipeline stages and services." },
  { key: "users", label: "Settings — Users", group: "Pages", href: "/admin/settings/users", description: "Create, edit and deactivate admin users." },
  { key: "roles", label: "Settings — Roles", group: "Pages", href: "/admin/settings/roles", description: "Create roles and choose which pages they can open." },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key) as PermissionKey[];

export function isPermissionKey(v: unknown): v is PermissionKey {
  return typeof v === "string" && (ALL_PERMISSION_KEYS as string[]).includes(v);
}

/** Normalises whatever is stored in the DB into a clean list of known keys. */
export function parsePermissions(value: unknown): PermissionKey[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isPermissionKey);
}

export function hasPermission(perms: readonly string[], key: PermissionKey) {
  return perms.includes(key);
}

export function permissionLabel(key: string) {
  return PERMISSIONS.find((p) => p.key === key)?.label ?? key;
}

/** Default roles created on first run / by the seed. */
export const DEFAULT_ROLES = [
  {
    name: "Administrator",
    description: "Full access to every page, including users and roles.",
    permissions: ALL_PERMISSION_KEYS,
    isSystem: true,
  },
  {
    name: "Dispatcher",
    description: "Works the quote inbox and customers; no settings access.",
    permissions: ["dashboard", "quotes", "quotes.manage", "shipments", "shipments.manage", "customers"] as PermissionKey[],
    isSystem: false,
  },
  {
    name: "Viewer",
    description: "Read-only access to the dashboard and quotes.",
    permissions: ["dashboard", "quotes", "shipments"] as PermissionKey[],
    isSystem: false,
  },
];
