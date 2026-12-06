import { Suspense, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useRoutes } from "react-router-dom";
import { ChevronRight, Lock, Menu, SearchX } from "lucide-react";
import { RequireSession } from "@app/auth/RequireSession";
import { AUTH_ROUTES } from "@/screens/auth/authRoutes";
import { SAAS_ADMIN_ROUTES } from "@/screens/saas-admin/saasAdminRoutes";
import { ORGANIZATION_ADMIN_ROUTES } from "@/screens/organization-admin/organizationAdminRoutes";
import { CUSTOMER_PORTAL_ROUTES } from "@/screens/customer-portal/customerPortalRoutes";
import { useAppSelector } from "@store/hooks";
import { selectAuth } from "@services/auth/authSlice";
import { canAny } from "@services/authorization/permissions";
import { requiredPermissionsForPath } from "@/navigation/routeAccess";
import { SideNavigation } from "../navigation/SideNavigation.tsx";
import { resolveNavigation } from "../navigation/resolveNavigation.ts";
import {
  SCREEN_ROUTES,
  modulePath,
  type ScreenRoute,
} from "../navigation/screenRegistry.ts";
import { BaseScreen } from "@layouts";

interface ScreenDefinition {
  title: string;
  description?: string;
  phase?: number;
  module?: string;
  area?: string;
  path?: string;
}

function matchesPattern(pattern: string, pathname: string): boolean {
  const source = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(":instanceId", "[^/]+");
  return new RegExp(`^${source}/?$`).test(pathname);
}

const SCREEN_PATH_PREFIX = "/instances/:instanceId/";

function findScreen(
  pathname: string,
  instanceId: string,
): ScreenRoute | undefined {
  if (!pathname.startsWith(`/instances/${instanceId}/`)) return undefined;
  const rest = pathname.slice(`/instances/${instanceId}/`.length);
  if (!rest) return undefined;
  return [...SCREEN_ROUTES]
    .filter((a): a is ScreenRoute => !!a.path)
    .sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0))
    .find((item) => {
      if (!item.path) return false;
      const template = item.path.slice(SCREEN_PATH_PREFIX.length);
      return rest === template || rest.startsWith(`${template}/`);
    });
}

const moduleRootAliases = new Map<string, string>();
for (const route of SCREEN_ROUTES) {
  if (!route.path) continue;
  const root = route.path.replace(/\/[^/]+$/, "");
  const rest = root.slice(SCREEN_PATH_PREFIX.length);
  if (rest.split("/").length >= 2 && !moduleRootAliases.has(root)) {
    moduleRootAliases.set(root, route.path);
  }
}

function resolveAlias(pathname: string, instanceId: string): string | null {
  for (const [alias, target] of moduleRootAliases) {
    if (matchesPattern(alias, pathname))
      return target.replace(":instanceId", instanceId);
  }
  return null;
}

function renderScreen(screen: ScreenDefinition, returnHref: string) {
  return (
    <BaseScreen
      title={screen.title ?? "Screen"}
      description={screen.description}
      breadcrumbs={[
        { label: "Workspaces" },
        { label: screen.title ?? "Screen" },
      ]}
      backTo={returnHref}
      backLabel="Return to available work"
    >
      <div className="rounded-xl border border-[hsl(var(--border))] bg-card p-6">
        <p className="text-sm font-medium text-[hsl(var(--foreground))]">
          {screen.title} is not available yet
        </p>
        <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
          This capability has a registered route, but its workspace screen has
          not been implemented.
        </p>
        <div className="mt-4 text-xs text-[hsl(var(--muted-foreground))]">
          <p>Path: {screen.path ?? "unknown"}</p>
        </div>
      </div>
    </BaseScreen>
  );
}

function NotAvailable() {
  return (
    <section className="rounded-xl border border-[hsl(var(--border))] bg-card p-10 text-center">
      <SearchX className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))]" />
      <h1 className="mt-4 text-lg font-semibold text-[hsl(var(--foreground))]">
        Page not available
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-[hsl(var(--muted-foreground))]">
        This address does not match any screen you have access to. Use the
        navigation to reach a capability you are entitled to.
      </p>
    </section>
  );
}

function AccessDenied() {
  return (
    <section className="rounded-xl border border-[hsl(var(--border))] bg-card p-10 text-center">
      <Lock className="mx-auto h-8 w-8 text-[hsl(var(--muted-foreground))]" />
      <h1 className="mt-4 text-lg font-semibold text-[hsl(var(--foreground))]">
        Access denied
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-[hsl(var(--muted-foreground))]">
        You do not have permission to view this screen. Use the navigation to
        reach a capability you are entitled to.
      </p>
    </section>
  );
}

function WorkArea({ instanceId }: { instanceId: string }) {
  const location = useLocation();
  const auth = useAppSelector(selectAuth);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [location.pathname]);

  const areas = resolveNavigation(auth.permissions, instanceId);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 rounded bg-white p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to main content
      </a>

      {drawerOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
        />
      ) : null}

      <SideNavigation
        instanceId={instanceId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      <div className="lg:pl-72">
        <TopBar
          instanceId={instanceId}
          onOpenNavigation={() => setDrawerOpen(true)}
        />

        <main
          id="main-content"
          className="mx-auto max-w-[1400px] px-4 py-6 md:px-8"
        >
          <SurfaceBody
            instanceId={instanceId}
            permissions={auth.permissions}
            headingRef={headingRef}
          />
        </main>
      </div>
    </div>
  );
}

function TopBar({
  instanceId,
  onOpenNavigation,
}: {
  instanceId: string;
  onOpenNavigation: () => void;
}) {
  const location = useLocation();
  const auth = useAppSelector(selectAuth);
  const areas = resolveNavigation(auth.permissions, instanceId);
  const screen = findScreen(location.pathname, instanceId);
  const here = screen ? locateScreen(areas, screen) : null;

  return (
    <header className="sticky top-0 z-20 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/80 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-8">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenNavigation}
          className="rounded-md border border-[hsl(var(--border))] p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 text-sm text-[hsl(var(--muted-foreground))]">
            <li className="truncate">
              {auth.selectedInstance?.name ?? "Workspace"}
            </li>
            {here ? (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--muted-foreground))]" />
                <li className="truncate">{here.area}</li>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--muted-foreground))]" />
                <li className="truncate font-medium text-[hsl(var(--foreground))]">
                  {here.item}
                </li>
              </>
            ) : null}
          </ol>
        </nav>
        {auth.selectedInstance ? (
          <Link
            to="/instance-selector"
            className="shrink-0 rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--accent))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--ring))]"
          >
            Switch organization
          </Link>
        ) : null}
      </div>
    </header>
  );
}

function locateScreen(
  areas: ReturnType<typeof resolveNavigation>,
  screen: Pick<ScreenRoute, "phase" | "module">,
): { area: string; item: string; href: string } | null {
  const key = `${screen.phase ?? 0}:${screen.module ?? ""}`;
  for (const area of areas) {
    for (const item of area.items) {
      if (`${item.phase}:${item.module}` === key) {
        return { area: area.label, item: item.label, href: item.href };
      }
    }
  }
  return null;
}

interface SurfaceBodyProps {
  instanceId: string;
  permissions: string[];
  headingRef: React.RefObject<HTMLHeadingElement>;
}

function SurfaceBody({
  instanceId,
  permissions,
  headingRef,
}: SurfaceBodyProps) {
  const location = useLocation();
  const screen = findScreen(location.pathname, instanceId);
  if (screen) {
    const required = requiredPermissionsForPath(location.pathname);
    if (required === null) {
      // Unmapped instance route — deny by default.
      return <AccessDenied />;
    }
    if (!canAny(permissions, required)) {
      return <AccessDenied />;
    }
    const areas = resolveNavigation(permissions, instanceId);
    const here = locateScreen(areas, screen);
    return (
      <>
        <header className="mb-6">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-bold text-[hsl(var(--foreground))] outline-none tracking-tight md:text-3xl"
          >
            {screen.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-[hsl(var(--muted-foreground))]">
            {screen.description}
          </p>
          {here ? (
            <Link
              to={here.href}
              className="mt-2 inline-block text-xs font-medium text-[hsl(var(--primary))] hover:underline"
            >
              Go to {here.item}
            </Link>
          ) : null}
        </header>
        {renderScreen(
          screen,
          here?.href ?? areas[0]?.items[0]?.href ?? "/instance-selector",
        )}
      </>
    );
  }

  const alias = resolveAlias(location.pathname, instanceId);
  if (alias) return <Navigate to={alias} replace />;

  return <NotAvailable />;
}

function AppRoutes({ instanceId }: { instanceId: string }) {
  const routes = useRoutes([
    { path: "/", element: <Navigate to="/login" replace /> },
    ...AUTH_ROUTES,
    ...SAAS_ADMIN_ROUTES,
    ...ORGANIZATION_ADMIN_ROUTES,
    ...CUSTOMER_PORTAL_ROUTES,
    {
      path: `/instances/${instanceId}/*`,
      element: <WorkArea instanceId={instanceId} />,
    },
    { path: "*", element: <NotAvailable /> },
  ]);
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <span className="text-sm text-slate-500">Loading…</span>
        </div>
      }
    >
      {routes}
    </Suspense>
  );
}

export function ServiceManagementApplication() {
  const auth = useAppSelector(selectAuth);
  const instanceId = auth.selectedInstance?._id ?? null;
  const location = useLocation();

  return (
    <RequireSession>
      {!instanceId && location.pathname.startsWith("/instances/") ? (
        <Navigate to="/instance-selector" replace />
      ) : (
        <AppRoutes instanceId={instanceId ?? ""} />
      )}
    </RequireSession>
  );
}
