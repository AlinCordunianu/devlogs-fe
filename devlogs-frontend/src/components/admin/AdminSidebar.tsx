"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/posts", label: "Posts", icon: FileText },
  { href: "/admin/media", label: "Media", icon: ImageIcon },
  { href: "/admin/users", label: "Users", icon: Users },
];

export default function AdminSidebar({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const manageUsers = user?.roles.some((role) =>
    ["ROLE_SUPERADMIN", "ROLE_ADMIN"].includes(role),
  );
  return (
    <div className="flex h-full flex-col bg-card p-3">
      <Link
        href="/admin"
        onClick={onNavigate}
        aria-label="DevLogs overview"
        className="mb-8 flex h-12 items-center gap-3 rounded-md px-2"
      >
        {collapsed ? (
          <BrandLogo compact className="size-9 shrink-0 object-contain" />
        ) : (
          <span className="min-w-0">
            <BrandLogo className="-my-3.5 block h-auto w-[180px] max-w-full" />
            <span className="block text-xs text-muted-foreground">
              Editorial workspace
            </span>
          </span>
        )}
      </Link>
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          Workspace
        </p>
      )}
      <nav aria-label="Admin navigation" className="space-y-1">
        {links
          .filter((link) => link.href !== "/admin/users" || manageUsers)
          .map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                  active && "bg-accent text-foreground",
                  collapsed && "justify-center px-2",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {!collapsed && label}
              </Link>
            );
          })}
      </nav>
      <div className="mt-auto border-t pt-4">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="View public site"
          title={collapsed ? "View site" : undefined}
          className="flex items-center justify-center gap-2 rounded-md p-2 text-xs text-muted-foreground hover:bg-accent"
        >
          {!collapsed && "View site"}
          <ArrowUpRight className="size-4" />
        </Link>
        {!collapsed && (
          <p className="px-3 pt-4 text-[11px] text-muted-foreground">
            A space for ideas worth sharing.
          </p>
        )}
      </div>
    </div>
  );
}
