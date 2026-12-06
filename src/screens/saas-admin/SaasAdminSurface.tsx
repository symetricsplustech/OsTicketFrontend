import { useEffect, useMemo } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SearchX } from "lucide-react";
import { SaasAdminSidebar } from "@/screens/sidebar/SaasAdminSidebar";
import { Unauthorized } from "@app/layouts/Unauthorized";
import { NotFound } from "@app/layouts/NotFound";
import { WorkspaceShell } from "@layouts/WorkspaceShell";
import { useAppSelector } from "@store/hooks";
import { selectPermissions } from "@services/auth/authSlice";
import {
  canAccessSaasAdmin,
  canViewSaasAdminItem,
  firstAccessibleSaasAdminPath,
  SAAS_ADMIN_BASE_PATH,
  SAAS_ADMIN_NAVIGATION,
  type SaasAdminNavigationSection,
  type SaasAdminNavigationItem,
} from "@/navigation/saasAdminNavigation.tsx";
import {
  canAccessOrganizationAdmin,
  firstAccessibleOrganizationAdminPath,
} from "@/navigation/organizationAdminNavigation.tsx";

interface FlatItem {
  section: SaasAdminNavigationSection;
  item: SaasAdminNavigationItem;
}

function NotAvailable({ item }: { item: SaasAdminNavigationItem }) {
  return (
    <section className="rounded-xl border border-[hsl(var(--border))] bg-card p-10 text-center">
      <SearchX className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))]" />
      <h1 className="mt-4 text-lg font-semibold text-[hsl(var(--foreground))]">
        Access restricted
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-[hsl(var(--muted-foreground))]">
        Your permissions do not include{" "}
        <span className="font-medium text-[hsl(var(--foreground))]">
          {item.label}
        </span>
        . Use the navigation to reach a capability you are entitled to.
      </p>
    </section>
  );
}

function navPathMatches(pattern: string, pathname: string): boolean {
  if (pattern === pathname) return true;
  const escaped = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/:[A-Za-z]+/g, "[^/]+");
  return new RegExp(`^${escaped}(/.*)?$`).test(pathname);
}

export function SaasAdminSurface() {
  const location = useLocation();
  const navigate = useNavigate();
  const permissions = useAppSelector(selectPermissions);

  const flat = useMemo<FlatItem[]>(
    () =>
      SAAS_ADMIN_NAVIGATION.flatMap((section) =>
        section.items.map((item) => ({ section, item })),
      ),
    [],
  );

  const hasAccess = useMemo(
    () => canAccessSaasAdmin(permissions),
    [permissions],
  );

  const matched = useMemo<FlatItem | null>(
    () =>
      flat.find((entry) =>
        navPathMatches(entry.item.path, location.pathname),
      ) ?? null,
    [flat, location.pathname],
  );

  const atBasePath =
    location.pathname === SAAS_ADMIN_BASE_PATH ||
    location.pathname === `${SAAS_ADMIN_BASE_PATH}/`;

  useEffect(() => {
    if (!hasAccess || !atBasePath) return;
    const target = firstAccessibleSaasAdminPath(permissions);
    if (target) navigate(target, { replace: true });
  }, [hasAccess, atBasePath, permissions, navigate]);

  if (!hasAccess) {
    if (canAccessOrganizationAdmin(permissions)) {
      const orgTarget = firstAccessibleOrganizationAdminPath(permissions);
      if (orgTarget) return <Navigate to={orgTarget} replace />;
    }
    return <Unauthorized />;
  }

  if (atBasePath) {
    return null;
  }

  if (!matched) {
    return <NotFound />;
  }

  const current = matched;
  const canViewCurrent = canViewSaasAdminItem(
    permissions,
    current.section,
    current.item,
  );

  return (
    <WorkspaceShell
      showBreadcrumbs={false}
      sidebar={({ open, onClose }) => (
        <SaasAdminSidebar
          open={open}
          onClose={onClose}
        />
      )}
    >
      {canViewCurrent ? <Outlet /> : <NotAvailable item={current.item} />}
    </WorkspaceShell>
  );
}
