"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Code,
  House,
  Inbox,
  LogOut,
  Plus,
  Search,
  Settings,
  Store,
  Truck,
  Users,
  Receipt,
  MessageSquare,
  CalendarDays,
  Newspaper,
} from "lucide-react";
import { BrandMark, BrandWordmark } from "@/components/Logo";
import { logoutAction } from "@/app/admin/actions";
import type { PermissionKey } from "@/lib/permissions";

type NavItem = { href: string; label: string; icon: React.ReactNode; count?: number; exact?: boolean; perm: PermissionKey };

export function AdminShell({
  user,
  permissions,
  newCount,
  messageCount = 0,
  recent,
  children,
}: {
  user: { name: string; email: string; role: string };
  permissions: PermissionKey[];
  newCount: number;
  messageCount?: number;
  recent: { id: number; label: string }[];
  children: React.ReactNode;
}) {
  const can = (key: PermissionKey) => permissions.includes(key);
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const nav: NavItem[] = (
    [
      { href: "/admin", label: "Home", icon: <House />, exact: true, perm: "dashboard" },
      { href: "/admin/quotes", label: "Quotes", icon: <Inbox />, count: newCount, perm: "quotes" },
      { href: "/admin/shipments", label: "Shipments", icon: <Truck />, perm: "shipments" },
      { href: "/admin/invoices", label: "Invoices", icon: <Receipt />, perm: "billing" },
      { href: "/admin/customers", label: "Customers", icon: <Users />, perm: "customers" },
      { href: "/admin/messages", label: "Messages", icon: <MessageSquare />, count: messageCount, perm: "messages" },
      { href: "/admin/schedules", label: "Schedules", icon: <CalendarDays />, perm: "schedules" },
      { href: "/admin/content", label: "News & guides", icon: <Newspaper />, perm: "content" },
    ] as NavItem[]
  ).filter((item) => can(item.perm));

  const initials = (user.name || user.email)
    .split(/[\s._-]+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isActive = (item: NavItem) => {
    const [path] = item.href.split("?");
    return item.exact ? pathname === path : pathname.startsWith(path) && !item.href.includes("?");
  };

  return (
    <div className="admin">
      <header className="a-topbar">
        <Link className="a-topbar-brand" href="/admin">
          <BrandMark className="" />
          <BrandWordmark stacked={false} />
          <small>Admin</small>
        </Link>
        <div className="a-search">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q")?.toString().trim() ?? "";
              router.push(q ? `/admin/shipments?q=${encodeURIComponent(q)}` : "/admin/shipments");
            }}
          >
            <Search size={15} className="lead" />
            <input name="q" placeholder="Search shipments, customers, references…" aria-label="Search" />
            <kbd>
              <span>⌘</span>
              <span>K</span>
            </kbd>
          </form>
        </div>
        <div className="a-topbar-actions">
          <Link className="a-icon-btn" href="/quote" target="_blank" title="View public site">
            <Store size={17} />
          </Link>
          {can("quotes") && (
            <Link className="a-icon-btn" href="/admin/quotes?status=NEW" title="New quote requests">
              <Bell size={17} />
              {newCount > 0 && <span className="dot" />}
            </Link>
          )}
          <div className="a-account" ref={menuRef}>
            <button
              className="a-account-btn"
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className="a-avatar">{initials}</span>
              {user.name}
            </button>
            {menuOpen && (
              <div className="a-menu" role="menu">
                <div className="a-menu-item current">
                  <span className="a-avatar brand">
                    <BrandMark className="" />
                  </span>
                  Vora Cargo
                  <Code size={14} style={{ marginLeft: "auto", color: "#8a8a8a" }} />
                </div>
                <Link className="a-menu-item" href="/admin" role="menuitem" onClick={() => setMenuOpen(false)}>
                  <span className="a-avatar">VC</span>
                  Vora Cargo
                </Link>
                {can("users") && (
                  <Link className="a-menu-item" href="/admin/settings/users" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <Plus size={16} />
                    Add user
                  </Link>
                )}
                <hr />
                <div className="a-menu-item">
                  <span className="a-avatar">{initials}</span>
                  <span>
                    {user.name}
                    <small>{user.role || user.email}</small>
                  </span>
                </div>
                <form action={logoutAction}>
                  <button className="a-menu-item" type="submit" role="menuitem">
                    <LogOut size={16} />
                    Log out
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside className="a-sidebar">
        <nav className="a-nav" aria-label="Admin navigation">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className={isActive(item) ? "active" : ""}>
              {item.icon}
              {item.label}
              {item.count ? <span className="count">{item.count}</span> : null}
            </Link>
          ))}
          {can("quotes") && (
            <>
          <div className="a-nav-section">
            Pipeline <ChevronRight size={12} />
          </div>
          {[
            ["NEW", "New"],
            ["REVIEWING", "Reviewing"],
            ["QUOTED", "Quoted"],
            ["BOOKED", "Booked"],
            ["CLOSED", "Closed"],
          ].map(([value, label]) => (
            <Link key={value} className="sub" href={`/admin/quotes?status=${value}`}>
              <span className={`a-badge ${value}`} style={{ height: 8, width: 8, padding: 0, borderRadius: 4 }} />
              {label}
            </Link>
          ))}
          <div className="a-nav-section">
            Channels <ChevronDown size={12} />
          </div>
          <Link className="sub" href="/" target="_blank">
            <Store size={16} />
            Public website
          </Link>
          <Link className="sub" href="/track" target="_blank">
            <Truck size={16} />
            Track a shipment
          </Link>
          <Link className="sub" href="/login" target="_blank">
            <Users size={16} />
            My Vora Cargo (customers)
          </Link>
            </>
          )}
        </nav>

        <div className="a-sidebar-foot">
          {recent.length > 0 && (
            <>
              <div className="a-nav-section">Recent requests</div>
              <div className="a-nav recent">
                {recent.map((r) => (
                  <Link key={r.id} href={`/admin/quotes/${r.id}`} title={r.label}>
                    {r.label}
                  </Link>
                ))}
              </div>
            </>
          )}
          {can("settings") && (
            <nav className="a-nav" style={{ marginTop: 10 }}>
              <Link href="/admin/settings" className={pathname.startsWith("/admin/settings") ? "active" : ""}>
                <Settings />
                Settings
              </Link>
            </nav>
          )}
        </div>
      </aside>

      <main className="a-main">
        <nav className="a-mobile-nav" aria-label="Admin navigation">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className={isActive(item) ? "active" : ""}>
              {item.label}
            </Link>
          ))}
          {can("settings") && <Link href="/admin/settings">Settings</Link>}
        </nav>
        <div className="a-page">{children}</div>
      </main>
    </div>
  );
}
