import React, { type ReactNode, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogOut, Menu, ChevronRight } from "lucide-react";
import {
  LayoutDashboard,
  LifeBuoy,
  Ticket,
} from "lucide-react";
import { logout, selectAuth } from "@services/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { cn } from "@utils/cn";

interface CustomerPortalShellProps {
  children?: ReactNode;
  className?: string;
}

/**
 * Customer portal shell — simplified layout for customer contacts.
 * No admin sidebar; top navigation with ticket tracking focus.
 */
const IconMap: Record<string, React.ComponentType<{ className?: string }>> =
  {
    "layout-dashboard": LayoutDashboard,
    "life-buoy": LifeBuoy,
    ticket: Ticket,
  };

export function CustomerPortalShell({
  children,
  className,
}: CustomerPortalShellProps) {
  const auth = useAppSelector(selectAuth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSignOut = () => {
    dispatch(logout());
    navigate("/login");
  };

  const breadcrumbSegments = location.pathname
    .split("/")
    .slice(2)
    .filter(Boolean);

  return (
    <div className={cn("min-h-screen bg-background text-foreground", className)}>
      <a
        href="#customer-portal-content"
        className="sr-only z-50 rounded bg-[hsl(var(--card))] px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to main content
      </a>

      {drawerOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-[hsl(var(--foreground))]/20 lg:hidden"
        />
      ) : null}

      {/* Left navigation */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-20 flex w-64 flex-col border-r border-[hsl(var(--border))] bg-card transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-0 lg:auto lg:flex lg:min-h-full lg:w-auto lg:flex-col lg:border-r lg:border-[hsl(var(--border))] lg:bg-card",
          drawerOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Navigation"
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[hsl(var(--border))] px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] font-semibold text-sm">
            C
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">
              Customer Portal
            </p>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              {auth.selectedInstance?.name ?? "Portal"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md p-1.5 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] lg:hidden"
          >
            <span className="sr-only">Close navigation</span>
            <ChevronRight className="h-5 w-5 rotate-180" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <NavItem
            to="/portal/dashboard"
            label="Dashboard"
            icon="layout-dashboard"
            current={breadcrumbSegments[0] === "dashboard"}
          />
          <NavItem
            to="/portal/tickets"
            label="My Tickets"
            icon="life-buoy"
            current={breadcrumbSegments[0] === "tickets"}
          />
          <NavItem
            to="/portal/tickets/create"
            label="New Ticket"
            icon="ticket"
            current={breadcrumbSegments.includes("create")}
          />
        </nav>

        <footer className="border-t border-[hsl(var(--border))] p-3">
          <div className="flex items-center gap-2 px-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] text-xs font-semibold">
              {auth.user?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[hsl(var(--foreground))]">
                {auth.user?.name ?? "Customer"}
              </p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Customer Contact
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full rounded-md px-2.5 py-2 text-sm text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </footer>
      </aside>

      {/* Header */}
      <header
        className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur px-4 md:px-6"
      >
        <button
          type="button"
          aria-label="Open navigation"
          onClick={() => setDrawerOpen(true)}
          className="rounded-md p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 overflow-hidden">
            <li className="truncate text-sm text-[hsl(var(--muted-foreground))]">
              Customer Portal
            </li>
            {breadcrumbSegments.map((segment, idx) => (
              <React.Fragment key={idx}>
                <ChevronRight className="h-3 w-3 shrink-0 text-[hsl(var(--muted-foreground))]" />
                <li className="truncate font-medium text-[hsl(var(--foreground))]">
                  {segment
                    .replace(/-/g, " ")
                    .replace(/\b\w/g, (c) => c.toUpperCase())}
                </li>
              </React.Fragment>
            ))}
          </ol>
        </nav>
        <div className="flex items-center gap-2 ml-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="hidden md:flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            Sign out
          </button>
        </div>
      </header>

      <main id="customer-portal-content" className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        {children}
      </main>
    </div>
  );
}

function NavItem({
  to,
  label,
  icon,
  current,
}: {
  to: string;
  label: string;
  icon: string;
  current: boolean;
}) {
  const Icon = IconMap[icon] ?? LayoutDashboard;
  return (
    <Link
      to={to}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
        current
          ? "bg-[hsl(var(--primary))/0.1] text-[hsl(var(--primary))]"
          : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))]",
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="font-medium">{label}</span>
    </Link>
  );
}
