import type { ReactNode } from "react";
import { ChevronRight, LogOut, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { cn } from "@utils/cn";

export interface ShellHeaderProps {
  onOpenNavigation?: () => void;
  onSignOut?: () => void;
  breadcrumbs?: ReactNode;
  showBreadcrumbs?: boolean;
  title?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Sticky, blurred top header with breadcrumb + sign-out, shared across admin
 * surfaces. Presentational only — callers supply handlers and content.
 */
export function ShellHeader({
  onOpenNavigation,
  onSignOut,
  breadcrumbs,
  showBreadcrumbs = true,
  title,
  actions,
  className,
}: ShellHeaderProps) {
  const auth = useAppSelector(selectAuth);
  const navigate = useNavigate();

  const handleSignOut = () => {
    onSignOut ? onSignOut() : navigate("/login");
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur px-4 md:px-6",
        className,
      )}
    >
      {onOpenNavigation ? (
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenNavigation}
          className="rounded-md p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      ) : null}
      {showBreadcrumbs ? (
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 overflow-hidden">
            <li className="truncate text-sm text-[hsl(var(--muted-foreground))]">
              {auth.selectedInstance?.name ?? "Workspace"}
            </li>
            {breadcrumbs ? (
              <li className="flex min-w-0 items-center gap-1.5 truncate">
                <ChevronRight className="h-3 w-3 shrink-0 text-[hsl(var(--muted-foreground))]" />
                {breadcrumbs}
              </li>
            ) : null}
          </ol>
        </nav>
      ) : null}
      <div className="ml-auto flex items-center gap-2">
        {auth.user ? (
          <span className="hidden md:block text-xs text-[hsl(var(--muted-foreground))]">
            {auth.user.name}
          </span>
        ) : null}
        {onSignOut ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="hidden md:flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            Sign out
          </button>
        ) : null}
        {actions}
      </div>
    </header>
  );
}
