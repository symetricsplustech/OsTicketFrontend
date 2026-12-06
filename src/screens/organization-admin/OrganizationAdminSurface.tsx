import { useMemo } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { OrganizationAdminSidebar } from "@/screens/sidebar/OrganizationAdminSidebar";
import { Unauthorized } from "@app/layouts/Unauthorized";
import { WorkspaceShell } from "@layouts/WorkspaceShell";
import { useAppSelector } from "@store/hooks";
import { selectPermissions } from "@services/auth/authSlice";
import {
  canAccessOrganizationAdmin,
  canViewOrganizationAdminItem,
  locateOrganizationAdminScreen,
} from "@/navigation/organizationAdminNavigation.tsx";
import {
  canAccessSaasAdmin,
  firstAccessibleSaasAdminPath,
} from "@/navigation/saasAdminNavigation.tsx";
import { NotificationBell } from "@/components/common/NotificationBell";
import { cn } from "@utils/cn";

function NotAvailable({ label }: { label: string }) {
  return (
    <section className={cn(
      "rounded-xl border border-[hsl(var(--border))] bg-card p-10 text-center",
    )}>
      <div className="mx-auto flex items-center justify-center h-48">
        <span className="text-[hsl(var(--muted-foreground))] text-sm">
          No content available for {label}
        </span>
      </div>
    </section>
  );
}

/**
 * Organization Admin surface: shell for the Organization Admin workspace. All access
 * is scoped to the signed-in user's organization permissions.
 *
 * Shares the same WorkspaceShell chrome as SaaS Admin so both admin surfaces
 * look and behave consistently.
 */
export function OrganizationAdminSurface() {
  const location = useLocation();
  const permissions = useAppSelector(selectPermissions);

  const hasAccess = useMemo(
    () => canAccessOrganizationAdmin(permissions),
    [permissions],
  );
  const current = useMemo(
    () => locateOrganizationAdminScreen(location.pathname),
    [location.pathname],
  );

  const canViewCurrent = useMemo(() => {
    if (!current) return false;
    if (current.child) {
      return (
        canViewOrganizationAdminItem(permissions, current.item) &&
        canViewOrganizationAdminItem(permissions, current.child)
      );
    }
    return canViewOrganizationAdminItem(permissions, current.item);
  }, [current, permissions]);

  if (!hasAccess) {
    if (canAccessSaasAdmin(permissions)) {
      const saasTarget = firstAccessibleSaasAdminPath(permissions);
      if (saasTarget) return <Navigate to={saasTarget} replace />;
    }
    return <Unauthorized />;
  }

  return (
    <WorkspaceShell
      actions={<NotificationBell />}
      sidebar={({ open, onClose }) => (
        <OrganizationAdminSidebar
          open={open}
          onClose={onClose}
        />
      )}
    >
      {canViewCurrent ? <Outlet /> : <NotAvailable label={current?.label ?? "this screen"} />}
    </WorkspaceShell>
  );
}
