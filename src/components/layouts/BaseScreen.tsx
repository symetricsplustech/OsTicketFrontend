import type { ReactNode } from "react";
import { useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { cn } from "@utils/cn";

export interface BaseScreenProps {
  /** Screen title. */
  title: string;
  /** Optional subtitle/description. */
  description?: string;
  /** Breadcrumb trail. */
  breadcrumbs?: Array<{ label: string; href?: string }>;
  /** Primary action rendered in the header. */
  primaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: "primary" | "ghost" | "secondary";
  };
  /** Secondary actions rendered in the header. */
  secondaryActions?: Array<{
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: "ghost" | "secondary" | "danger";
  }>;
  /** Back navigation. */
  backTo?: string;
  backLabel?: string;
  /** Screen content. */
  children: ReactNode;
  /** Loading state. */
  loading?: boolean;
  /** Empty state override. */
  emptyState?: {
    title: string;
    description?: string;
    action?: { label: string; onClick: () => void };
  };
  /** Error state override. */
  errorState?: {
    title: string;
    message: string;
    onRetry?: () => void;
  };
  /** CSS class overrides. */
  className?: string;
}

export function BaseScreen({
  title,
  description,
  breadcrumbs = [],
  primaryAction,
  secondaryActions = [],
  backTo,
  backLabel = "Back",
  children,
  loading = false,
  emptyState,
  errorState,
  className,
}: BaseScreenProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleRetry = useCallback(() => {
    navigate(location.pathname, { replace: true });
  }, [navigate, location.pathname]);

  if (errorState) {
    return (
      <BaseScreenShell
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
        backTo={backTo}
        backLabel={backLabel}
        className={className}
      >
        <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-8 text-center">
          <RefreshCw className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))] mb-3" />
          <h2 className="text-lg font-semibold text-[hsl(var(--foreground))]">
            {errorState.title}
          </h2>
          <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
            {errorState.message}
          </p>
          {errorState.onRetry ? (
            <Button
              key="retry"
              onClick={errorState.onRetry}
              className="mt-4"
            >
              Try Again
            </Button>
          ) : (
            <Button key="retry" onClick={handleRetry} className="mt-4">
              Refresh
            </Button>
          )}
        </div>
      </BaseScreenShell>
    );
  }

  if (loading) {
    return (
      <BaseScreenShell
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
        backTo={backTo}
        backLabel={backLabel}
        className={className}
      >
        <div className="flex min-h-[40vh] items-center justify-center">
          <span className="text-sm text-slate-500">Loading…</span>
        </div>
      </BaseScreenShell>
    );
  }

  if (emptyState && !children) {
    return (
      <BaseScreenShell
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
        backTo={backTo}
        backLabel={backLabel}
        className={className}
      >
        <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-12 text-center">
          <p className="text-sm font-medium text-[hsl(var(--foreground))]">
            {emptyState.title}
          </p>
          {emptyState.description && (
            <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
              {emptyState.description}
            </p>
          )}
          {emptyState.action && (
            <Button
              key="empty-action"
              onClick={emptyState.action.onClick}
              className="mt-4"
            >
              {emptyState.action.label}
            </Button>
          )}
        </div>
      </BaseScreenShell>
    );
  }

  return (
    <BaseScreenShell
      title={title}
      description={description}
      breadcrumbs={breadcrumbs}
      primaryAction={primaryAction}
      secondaryActions={secondaryActions}
      backTo={backTo}
      backLabel={backLabel}
      className={className}
    >
      {children}
    </BaseScreenShell>
  );
}

function BaseScreenShell({
  title,
  description,
  breadcrumbs,
  primaryAction,
  secondaryActions = [],
  backTo,
  backLabel,
  children,
  className,
}: {
  title: string;
  description?: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  primaryAction?: BaseScreenProps["primaryAction"];
  secondaryActions?: BaseScreenProps["secondaryActions"];
  backTo?: string;
  backLabel: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-6", className)}>
      <header>
        {backTo ? (
          <Link
            to={backTo}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        ) : null}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1.5 text-sm text-slate-500"
        >
          <ol className="flex items-center gap-1.5">
            {breadcrumbs.map((crumb, i) => (
              <li key={crumb.label} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-slate-300">/</span>}
                {crumb.href ? (
                  <Link
                    to={crumb.href}
                    className="truncate hover:text-slate-700 hover:underline"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate font-medium text-slate-800">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[hsl(var(--foreground))]">
              {title}
            </h1>
            {description && (
              <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                {description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {primaryAction && (
              <Button
                variant={primaryAction.variant ?? "primary"}
                disabled={primaryAction.disabled}
                onClick={primaryAction.onClick}
              >
                {primaryAction.label}
              </Button>
            )}
            {secondaryActions.map((action, i) => (
              <Button
                key={i}
                variant={action.variant ?? "ghost"}
                disabled={action.disabled}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

function Button(props: {
  variant?: "primary" | "ghost" | "secondary" | "danger";
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  const { variant = "primary", disabled, onClick, children, className } = props;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        disabled
          ? "opacity-50 cursor-not-allowed"
          : "",
        variant === "primary"
          ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:bg-[hsl(var(--primary-hover))]"
          : variant === "ghost"
            ? "bg-transparent text-[hsl(var(--foreground))] hover:bg-[hsl(var(--accent))]"
            : variant === "secondary"
              ? "bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] hover:bg-[hsl(var(--secondary-hover))]"
              : "bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))] hover:bg-[hsl(var(--destructive-hover))]",
        className,
      )}
    >
      {children}
    </button>
  );
}
