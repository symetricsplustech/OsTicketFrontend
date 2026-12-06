import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logout } from "@services/auth/authSlice";
import { useAppDispatch } from "@store/hooks";
import { cn } from "@utils/cn";
import { ShellHeader } from "@components/shell/ShellHeader";
import { ShellPage } from "@components/shell/ShellPage";

interface WorkspaceShellProps {
  children?: ReactNode;
  sidebar?: (props: {
    open: boolean;
    onClose: () => void;
  }) => ReactNode;
  breadcrumbs?: ReactNode;
  actions?: ReactNode;
  showBreadcrumbs?: boolean;
  className?: string;
}

/**
 * Unified admin workspace shell.
 *
 * Composes the reusable ShellHeader and ShellPage primitives with a
 * collapsible, surface-specific sidebar.
 */
export function WorkspaceShell({
  children,
  sidebar,
  breadcrumbs,
  actions,
  showBreadcrumbs = true,
  className,
}: WorkspaceShellProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleSignOut = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <div className={cn("min-h-screen bg-background text-foreground", className)}>
      <a
        href="#shell-content"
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

      {sidebar?.({
        open: drawerOpen,
        onClose: () => setDrawerOpen(false),
      })}

      <div className={cn("min-h-screen min-w-0", sidebar && "lg:pl-72")}>
        <ShellHeader
          onOpenNavigation={() => setDrawerOpen(true)}
          onSignOut={handleSignOut}
          breadcrumbs={breadcrumbs}
          showBreadcrumbs={showBreadcrumbs}
          actions={actions}
        />
        <ShellPage>{children}</ShellPage>
      </div>
    </div>
  );
}
