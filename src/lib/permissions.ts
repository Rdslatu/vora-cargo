/**
 * Every admin page / capability that a role can be granted.
 * Keys are stored in `roles.permissions` (JSON array of strings).
 */
export const PERMISSIONS = [
  { key: "dashboard", label: "Home dashboard", group: "Pages", href: "/admin", description: "Stats and recent activity." },
  { key: "quotes", label: "Quotes", group: "Pages", href: "/admin/quotes", description: "View quote requests and details." },
  { key: "quotes.manage", label: "Quotes — manage", group: "Actions", description: "Price quotes, update status, write notes, delete." },
  { key: "shipments", label: "Shipments", group: "Pages", href: "/admin/shipments", description: "View shipments, tracking numbers and history." },
  { key: "shipments.manage", label: "Shipments — manage", group: "Actions", description: "Create shipments, add milestones, documents and route legs." },
  { key: "billing", label: "Invoices", group: "Pages", href: "/admin/invoices", description: "Issue invoices and record payments." },
  { key: "customers", label: "Customers", group: "Pages", href: "/admin/customers", description: "Customer accounts: verify, deactivate, reset passwords." },
  { key: "messages", label: "Messages", group: "Pages", href: "/admin/messages", description: "Contact-form messages inbox." },
  { key: "schedules", label: "Schedules", group: "Pages", href: "/admin/schedules", description: "Maintain the public sailing / flight / truck schedule." },
  { key: "content", label: "News & guides", group: "Pages", href: "/admin/content", description: "Publish news, service updates and guides." },
  { key: "settings", label: "Settings", group: "Pages", href: "/admin/settings", description: "Site settings overview." },
  { key: "users", label: "Settings — Users", group: "Pages", href: "/admin/settings/users", description: "Create, edit and deactivate admin users." },
  { key: "roles", label: "Settings — Roles", group: "Pages", href: "/admin/settings/roles", description: "Create roles and choose which pages they can open." },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key) as PermissionKey[];

export function isPermissionKey(v: unknown): v is PermissionKey {
  return typeof v === "string" && (ALL_PERMISSION_KEYS as string[]).includes(v);
}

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

export const DEFAULT_ROLES = [
  {
    name: "Administrator",
    description: "Full access to every page, including users and roles.",
    permissions: ALL_PERMISSION_KEYS,
    isSystem: true,
  },
  {
    name: "Dispatcher",
    description: "Prices quotes, runs shipments and documents, answers messages.",
    permissions: ["dashboard", "quotes", "quotes.manage", "shipments", "shipments.manage", "customers", "messages", "schedules"] as PermissionKey[],
    isSystem: false,
  },
  {
    name: "Finance",
    description: "Invoices and payments, read-only shipments.",
    permissions: ["dashboard", "shipments", "billing", "customers"] as PermissionKey[],
    isSystem: false,
  },
  {
    name: "Viewer",
    description: "Read-only access to the dashboard, quotes and shipments.",
    permissions: ["dashboard", "quotes", "shipments"] as PermissionKey[],
    isSystem: false,
  },
];
