"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, PanelLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/api-error";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { LoadingState } from "@/components/admin/ResourceState";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);
  if (loading || !user)
    return <LoadingState label="Checking authentication..." />;
  const section = pathname.startsWith("/admin/users")
    ? "Users"
    : pathname.startsWith("/admin/posts")
      ? "Posts"
      : pathname.startsWith("/admin/media")
        ? "Media"
        : "Overview";
  const detail = pathname.endsWith("/new")
    ? "New article"
    : pathname.endsWith("/edit")
      ? "Edit article"
      : null;
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  const signOut = async () => {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      setLogoutError(apiError(error, "Could not sign out. Please try again."));
    } finally {
      setLoggingOut(false);
    }
  };
  return (
    <div className="min-h-screen md:flex">
      <a
        href="#admin-content"
        className="sr-only z-50 bg-card p-3 focus:not-sr-only focus:fixed"
      >
        Skip to content
      </a>
      <aside
        className={
          "sticky top-0 hidden h-screen shrink-0 border-r md:block " +
          (collapsed ? "w-19" : "w-60")
        }
      >
        <AdminSidebar collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between gap-3 border-b bg-background px-4 md:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              aria-label="Toggle sidebar"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft />
            </Button>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  DevLogs workspace navigation
                </SheetDescription>
                <AdminSidebar onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <div className="hidden h-5 border-l sm:block" />
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-sm"
            >
              <Link
                href="/admin"
                className="hidden text-muted-foreground sm:inline"
              >
                Workspace
              </Link>
              <span className="hidden text-muted-foreground sm:inline">/</span>
              <Link
                href={
                  section === "Overview"
                    ? "/admin"
                    : `/admin/${section.toLowerCase()}`
                }
                aria-current={!detail ? "page" : undefined}
              >
                {section}
              </Link>
              {detail && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <span aria-current="page" className="text-muted-foreground">
                    {detail}
                  </span>
                </>
              )}
            </nav>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                disabled={loggingOut}
                className="max-w-48"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs">
                  {name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden truncate sm:inline">{name}</span>
                <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="truncate">
                {user.email}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={loggingOut}
                onSelect={() => void signOut()}
              >
                <LogOut />
                {loggingOut ? "Signing out..." : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        {logoutError && (
          <p role="alert" className="px-6 pt-4 text-sm text-destructive">
            {logoutError}
          </p>
        )}
        <div
          id="admin-content"
          className="mx-auto max-w-[1440px] p-4 py-7 md:p-7 lg:p-10"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
