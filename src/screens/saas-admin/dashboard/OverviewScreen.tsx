import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2,
  Users,
  LifeBuoy,
  ClipboardCheck,
  Activity,
  AlertTriangle,
  Server,
  ShieldAlert,
  RefreshCw,
  Search,
  Eye,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { Button, ErrorState, Field, Input, Select } from "@components/common/ui";
import { SaasAdminScreen } from "@/screens/saas-admin/components/SaasAdminScreen";
import { StatusBadge } from "@/screens/saas-admin/components/ui";
import {
  useDashboardSummaryQuery,
  useDashboardRecentActivityQuery,
  useDashboardAlertsQuery,
  useDashboardOrganizationGrowthQuery,
  useDashboardOrganizationStatusQuery,
  useDashboardPlatformHealthQuery,
  useDashboardWorkQueueQuery,
  useDashboardAnalyticsQuery,
  useDashboardRecentActivityDetailQuery,
  useListOrganizationsQuery,
  useListAuditActorsQuery,
} from "@services/saasadmin";
import type { ApiRecord, DashboardFilters } from "@services/saasadmin";
import { SAAS_ADMIN_NAVIGATION } from "@/navigation/saasAdminNavigation";
import { useCan } from "@services/authorization/permissions";

const NAV_PATHS = SAAS_ADMIN_NAVIGATION.flatMap((section) =>
  section.items.map((item) => item.path),
);

function resolveAlertLink(link: unknown): string | null {
  const value = typeof link === "string" ? link : "";
  if (!value.startsWith("/saas-admin/")) return null;
  return NAV_PATHS.some(
    (path) => value === path || value.startsWith(`${path}/`),
  )
    ? value
    : null;
}

function num(value: unknown): string {
  return typeof value === "number" ? value.toLocaleString() : "—";
}

function dashboardRange(
  preset: string,
  customFrom: string,
  customTo: string,
  organizationId?: string,
): DashboardFilters | null {
  const now = new Date();
  let from: Date;
  let to: Date;

  if (preset === "custom") {
    if (!customFrom || !customTo) return null;
    from = new Date(`${customFrom}T00:00:00.000Z`);
    to = new Date(`${customTo}T23:59:59.999Z`);
    if (
      Number.isNaN(from.getTime()) ||
      Number.isNaN(to.getTime()) ||
      from > to ||
      to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000
    ) {
      return null;
    }
  } else {
    const days =
      preset === "today"
        ? 1
        : preset === "7d"
          ? 7
          : preset === "90d"
            ? 90
            : 30;
    to = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
      ) - 1,
    );
    from = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    from.setUTCDate(from.getUTCDate() - days + 1);
  }

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    ...(organizationId ? { organizationId } : {}),
  };
}

function distributionRows(value: unknown): ApiRecord[] {
  return Array.isArray(value) ? (value as ApiRecord[]) : [];
}

function comparisonHint(current: unknown, previous: unknown): string {
  if (typeof current !== "number" || typeof previous !== "number") {
    return "Comparison unavailable";
  }
  const delta = current - previous;
  if (delta === 0) return "No change vs previous period";
  return `${delta > 0 ? "+" : ""}${delta.toLocaleString()} vs previous period`;
}

function readRecord(source: unknown, ...path: string[]): unknown {
  let current: unknown = source;
  for (const key of path) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

interface MetricProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger";
  icon: ReactNode;
  onClick?: () => void;
}

const TONE: Record<NonNullable<MetricProps["tone"]>, string> = {
  default: "text-slate-900",
  success: "text-emerald-600",
  warning: "text-amber-600",
  danger: "text-red-600",
};

function Metric({
  label,
  value,
  hint,
  tone = "default",
  icon,
  onClick,
}: MetricProps) {
  const Component = onClick ? "button" : "div";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm${onClick ? " transition hover:border-brand-300 hover:shadow" : ""}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <span className="text-slate-400">{icon}</span>
      </div>
      <p className={`mt-2 text-2xl font-semibold ${TONE[tone]}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </Component>
  );
}

interface DistributionChartProps {
  title: string;
  rows: ApiRecord[];
  loading: boolean;
  error: boolean;
  onOpen?: () => void;
}

function DistributionChart({
  title,
  rows,
  loading,
  error,
  onOpen,
}: DistributionChartProps) {
  const chartData = rows.map((row) => ({
    label: String(row.label ?? "Unknown"),
    count: Number(row.count ?? 0),
  }));
  const summary = chartData
    .map((row) => `${row.label}: ${row.count}`)
    .join(", ");

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            aria-label={`Open ${title}`}
          >
            View <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {loading ? (
        <p className="py-8 text-sm text-slate-500">Loading chart…</p>
      ) : error ? (
        <p role="alert" className="py-8 text-sm text-red-600">
          Could not load this chart.
        </p>
      ) : chartData.length === 0 ? (
        <p className="py-8 text-sm text-slate-500">No data for this period.</p>
      ) : (
        <div
          className="h-48"
          role="img"
          aria-label={`${title}. ${summary}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(value) => [num(value), "Records"]} />
              <Legend />
              <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

const SEVERITY_VARIANT: Record<
  string,
  "active" | "pending" | "suspended" | "default"
> = {
  info: "default",
  warning: "pending",
  critical: "suspended",
};

export function DashboardOverviewScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const preset = searchParams.get("range") ?? "30d";
  const customFrom = searchParams.get("from") ?? "";
  const customTo = searchParams.get("to") ?? "";
  const organizationId = searchParams.get("organizationId") ?? "";
  const activitySearch = searchParams.get("activitySearch") ?? "";
  const [activitySearchDraft, setActivitySearchDraft] =
    useState(activitySearch);
  const resourceType = searchParams.get("resourceType") ?? "";
  const actorId = searchParams.get("actorId") ?? "";
  const outcome = searchParams.get("outcome") ?? "";
  const requestId = searchParams.get("requestId") ?? "";
  const activityPage = Math.max(
    1,
    Number.parseInt(searchParams.get("activityPage") ?? "1", 10) || 1,
  );
  const filters = useMemo(
    () =>
      dashboardRange(
        preset,
        customFrom,
        customTo,
        organizationId || undefined,
      ),
    [preset, customFrom, customTo, organizationId],
  );
  const requestFilters = filters ?? { from: "", to: "" };
  const canReadOrganizations = useCan("admin.organizations.read");
  const canReadAudit = useCan("admin.audit.read");
  const organizationsQuery = useListOrganizationsQuery(
    { page: 1, limit: 100, sortBy: "name", sortOrder: "asc" },
    { skip: !canReadOrganizations },
  );
  const actorsQuery = useListAuditActorsQuery(
    { page: 1, limit: 100 },
    { skip: !canReadAudit },
  );
  const summary = useDashboardSummaryQuery(requestFilters, {
    skip: !filters,
  });
  const activity = useDashboardRecentActivityQuery(
    {
      ...requestFilters,
      page: activityPage,
      limit: 8,
      ...(activitySearch ? { search: activitySearch } : {}),
      ...(resourceType ? { resourceType } : {}),
      ...(actorId ? { actorId } : {}),
      ...(outcome ? { outcome } : {}),
      ...(requestId ? { requestId } : {}),
    },
    { skip: !filters },
  );
  const alerts = useDashboardAlertsQuery();
  const growth = useDashboardOrganizationGrowthQuery(requestFilters, {
    skip: !filters,
  });
  const organizationStatus = useDashboardOrganizationStatusQuery(
    requestFilters,
    { skip: !filters },
  );
  const platformHealth = useDashboardPlatformHealthQuery();
  const analytics = useDashboardAnalyticsQuery(requestFilters, {
    skip: !filters,
  });
  const workQueue = useDashboardWorkQueueQuery(
    { ...requestFilters, page: 1, limit: 10 },
    { skip: !filters },
  );
  const selectedEventQuery = useDashboardRecentActivityDetailQuery(
    selectedEventId ?? "",
    { skip: !selectedEventId },
  );

  const s = summary.data?.data as ApiRecord | undefined;
  const events = (activity.data?.data?.rows ?? []) as ApiRecord[];
  const alertList = ((alerts.data?.data as ApiRecord | undefined)?.alerts ??
    []) as ApiRecord[];
  const health = platformHealth.data?.data as ApiRecord | undefined;
  const analyticsData = analytics.data?.data as ApiRecord | undefined;
  const metrics = (analyticsData?.metrics ?? {}) as ApiRecord;
  const charts = (analyticsData?.charts ?? {}) as ApiRecord;
  const newOrganizations =
    (metrics.newOrganizations as ApiRecord | undefined) ?? {};
  const failedJobs = (metrics.failedJobs as ApiRecord | undefined) ?? {};
  const slaCompliance = (metrics.slaCompliance as ApiRecord | undefined) ?? {};
  const breakdown = ((organizationStatus.data?.data as ApiRecord | undefined)
    ?.byStatus ?? []) as ApiRecord[];
  const growthSeries = (
    ((growth.data?.data as ApiRecord | undefined)?.series ?? []) as ApiRecord[]
  ).map((row) => ({
    period: String(row.period ?? ""),
    created: Number(row.created ?? 0),
    cumulative: Number(row.cumulativeOrganizations ?? 0),
  }));
  const wq = workQueue.data?.data as ApiRecord | undefined;

  const totalOrganizations = Number(readRecord(s, "organizations", "total") ?? 0);
  const activeOrganizations = Number(readRecord(s, "organizations", "active") ?? 0);
  const activePercent =
    totalOrganizations > 0
      ? Math.round((activeOrganizations / totalOrganizations) * 100)
      : null;
  const activityMeta = activity.data?.data?.meta as
    | { page: number; totalPages: number; total: number }
    | undefined;
  const selectedEvent = selectedEventQuery.data?.data as
    | ApiRecord
    | undefined;
  const selectedEventActor =
    selectedEvent && typeof selectedEvent.actor === "object"
      ? String((selectedEvent.actor as ApiRecord).email ?? "system")
      : String(selectedEvent?.actorEmail ?? "system");
  const lastRefreshed =
    String(analyticsData?.generatedAt ?? s?.generatedAt ?? "") || undefined;

  const setQueryParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (
      ["activitySearch", "resourceType", "actorId", "outcome", "requestId"].includes(
        key,
      )
    ) {
      next.set("activityPage", "1");
    }
    setSearchParams(next, { replace: true });
  };
  const changeRange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("range", value);
    if (value !== "custom") {
      next.delete("from");
      next.delete("to");
    }
    setSearchParams(next, { replace: true });
  };
  const changeCustomDate = (key: "from" | "to", value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("range", "custom");
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const refreshDashboard = () => {
    if (!filters) return;
    void summary.refetch();
    void activity.refetch();
    void alerts.refetch();
    void growth.refetch();
    void organizationStatus.refetch();
    void platformHealth.refetch();
    void analytics.refetch();
    void workQueue.refetch();
  };
  const customRangeError =
    preset === "custom" && customFrom && customTo && !filters
      ? "Choose a valid date range no longer than 366 days."
      : null;
  const organizations = organizationsQuery.data?.data ?? [];
  const actors = actorsQuery.data?.data ?? [];

  return (
    <SaasAdminScreen
      title="Dashboard Overview"
      description="Platform health and key metrics at a glance."
      breadcrumbs={[
        { label: "SaaS Admin" },
        { label: "Dashboard" },
        { label: "Overview" },
      ]}
    >
      <div className="space-y-6">
        <section
          aria-label="Dashboard filters"
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <Field label="Date range" htmlFor="dashboard-range">
              <Select
                id="dashboard-range"
                value={preset}
                onChange={(event) => changeRange(event.target.value)}
              >
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="custom">Custom range</option>
              </Select>
            </Field>
            {preset === "custom" ? (
              <>
                <Field label="From" htmlFor="dashboard-from">
                  <Input
                    id="dashboard-from"
                    type="date"
                    value={customFrom}
                    onChange={(event) =>
                      changeCustomDate("from", event.target.value)
                    }
                  />
                </Field>
                <Field label="To" htmlFor="dashboard-to">
                  <Input
                    id="dashboard-to"
                    type="date"
                    value={customTo}
                    onChange={(event) =>
                      changeCustomDate("to", event.target.value)
                    }
                  />
                </Field>
              </>
            ) : null}
            {canReadOrganizations ? (
              <Field label="Organization" htmlFor="dashboard-organization">
                <Select
                  id="dashboard-organization"
                  value={organizationId}
                  disabled={organizationsQuery.isLoading}
                  onChange={(event) =>
                    setQueryParam("organizationId", event.target.value)
                  }
                >
                  <option value="">All organizations</option>
                  {organizations.map((organization) => (
                    <option
                      key={String(organization.id)}
                      value={String(organization.id)}
                    >
                      {String(organization.name ?? organization.slug ?? organization.id)}
                    </option>
                  ))}
                </Select>
                {organizationsQuery.isError ? (
                  <span className="text-xs text-red-600">
                    Could not load organizations.
                  </span>
                ) : null}
              </Field>
            ) : null}
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                variant="secondary"
                onClick={refreshDashboard}
                disabled={!filters}
                className="min-h-11"
              >
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                Refresh
              </Button>
              {lastRefreshed ? (
                <span className="text-xs text-slate-500">
                  Updated {new Date(lastRefreshed).toLocaleString()}
                </span>
              ) : null}
            </div>
          </div>
          {customRangeError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {customRangeError}
            </p>
          ) : preset === "custom" && (!customFrom || !customTo) ? (
            <p className="mt-2 text-sm text-slate-500">
              Choose both dates to load the dashboard.
            </p>
          ) : null}
        </section>

        {summary.isError ? (
          <ErrorState message="Could not load the dashboard summary." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <Metric
              label="Total Organizations"
              value={summary.isLoading ? "…" : num(totalOrganizations)}
              hint={activePercent === null ? "Active share unavailable" : `${activePercent}% active`}
              icon={<Building2 className="h-4 w-4" />}
              onClick={() => navigate("/saas-admin/organizations/all-organizations")}
            />
            <Metric
              label="Active Staff"
              value={
                summary.isLoading ? "…" : num(readRecord(s, "staff", "active"))
              }
              hint={`${num(readRecord(s, "staff", "mfaAdoptionPercent"))}% MFA adoption`}
              tone="success"
              icon={<Users className="h-4 w-4" />}
              onClick={() =>
                navigate("/saas-admin/staff-management/staff-accounts")
              }
            />
            <Metric
              label="Open Tickets"
              value={
                summary.isLoading
                  ? "…"
                  : num(readRecord(s, "support", "openTickets"))
              }
              tone="warning"
              icon={<LifeBuoy className="h-4 w-4" />}
              onClick={() => navigate("/saas-admin/support-management/tickets")}
            />
            <Metric
              label="Pending Approvals"
              value={
                summary.isLoading
                  ? "…"
                  : num(readRecord(s, "approvals", "pending"))
              }
              tone={
                Number(readRecord(s, "approvals", "pending") ?? 0) > 0
                  ? "danger"
                  : "default"
              }
              icon={<ClipboardCheck className="h-4 w-4" />}
              onClick={() =>
                navigate("/saas-admin/approval-management/pending")
              }
            />
            <Metric
              label="Platform Health"
              value={
                platformHealth.isLoading
                  ? "…"
                  : platformHealth.isError
                    ? "Unavailable"
                    : String(health?.status ?? "Unknown")
              }
              hint={
                health?.environment
                  ? `${String(health.environment)} · v${String(health.version ?? "")}`
                  : undefined
              }
              tone={
                health?.status === "healthy"
                  ? "success"
                  : health?.status === "down"
                    ? "danger"
                    : "warning"
              }
              icon={<Server className="h-4 w-4" />}
              onClick={() =>
                navigate("/saas-admin/system-administration/health")
              }
            />
            <Metric
              label="New Organizations"
              value={
                analytics.isLoading ? "…" : num(newOrganizations.current)
              }
              hint={comparisonHint(
                newOrganizations.current,
                newOrganizations.previous,
              )}
              icon={<Building2 className="h-4 w-4" />}
              onClick={() => navigate("/saas-admin/organizations/all-organizations")}
            />
            <Metric
              label="SLA Compliance"
              value={
                analytics.isLoading
                  ? "…"
                  : slaCompliance.percent === null ||
                      slaCompliance.percent === undefined
                    ? "—"
                    : `${num(slaCompliance.percent)}%`
              }
              hint={`${num(slaCompliance.met)} met · ${num(slaCompliance.breached)} breached`}
              tone={
                typeof slaCompliance.percent === "number" &&
                slaCompliance.percent < 90
                  ? "warning"
                  : "success"
              }
              icon={<ClipboardCheck className="h-4 w-4" />}
              onClick={() =>
                navigate("/saas-admin/system-administration/sla-policies")
              }
            />
            <Metric
              label="Failed Jobs"
              value={analytics.isLoading ? "…" : num(failedJobs.current)}
              hint={comparisonHint(
                failedJobs.current,
                failedJobs.previous,
              )}
              tone={
                Number(failedJobs.current ?? 0) > 0
                  ? "danger"
                  : "success"
              }
              icon={<ShieldAlert className="h-4 w-4" />}
              onClick={() =>
                navigate("/saas-admin/system-administration/background-jobs")
              }
            />
            <Metric
              label="Integration Errors"
              value={
                summary.isLoading ? "…" : num(readRecord(s, "integrations", "error"))
              }
              tone={
                Number(readRecord(s, "integrations", "error") ?? 0) > 0
                  ? "danger"
                  : "default"
              }
              icon={<AlertTriangle className="h-4 w-4" />}
              onClick={() => navigate("/saas-admin/integrations/overview")}
            />
            <Metric
              label="Pending Webhooks"
              value={
                analytics.isLoading
                  ? "…"
                  : num(
                      distributionRows(charts.webhookDeliveriesByStatus)
                        .filter((row) =>
                          ["PENDING", "QUEUED", "RETRYING"].includes(
                            String(row.label).toUpperCase(),
                          ),
                        )
                        .reduce(
                          (total, row) => total + Number(row.count ?? 0),
                          0,
                        ),
                    )
              }
              hint="Awaiting delivery"
              icon={<Activity className="h-4 w-4" />}
              onClick={() => navigate("/saas-admin/integrations/webhooks")}
            />
          </div>
        )}

        {alerts.data || alerts.isLoading || alerts.isError ? (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-slate-900">Alerts</h3>
              {alertList.length > 0 ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                  {alertList.length}
                </span>
              ) : null}
            </div>
            {alerts.isLoading ? (
              <p className="mt-3 text-sm text-slate-500">Loading alerts…</p>
            ) : alerts.isError ? (
              <p role="alert" className="mt-3 text-sm text-red-600">
                Could not load alerts.
              </p>
            ) : alertList.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No active alerts. Platform is nominal.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {alertList.map((alert) => (
                  <li
                    key={String(alert.id)}
                    className="flex items-start justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">
                        {String(alert.title ?? "")}
                      </p>
                      {alert.detail ? (
                        <p className="text-xs text-slate-500">
                          {String(alert.detail)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge
                        status={String(alert.severity ?? "info")}
                        variant={
                          SEVERITY_VARIANT[String(alert.severity)] ?? "default"
                        }
                        size="sm"
                      />
                      {resolveAlertLink(alert.link) ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(resolveAlertLink(alert.link) as string)
                          }
                          className="min-h-11 text-xs font-medium text-brand-600 hover:underline"
                        >
                          View
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              Organization Growth
            </h3>
            {growth.isLoading ? (
              <p className="text-sm text-slate-500">Loading chart…</p>
            ) : growth.isError ? (
              <p role="alert" className="text-sm text-red-600">
                Could not load organization growth.
              </p>
            ) : growthSeries.length === 0 ? (
              <p className="text-sm text-slate-500">
                No organization growth data for this period.
              </p>
            ) : (
              <div
                className="h-64"
                role="img"
                aria-label={`Organization growth. ${growthSeries
                  .map((row) => `${row.period}: ${row.created} new, ${row.cumulative} total`)
                  .join("; ")}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={growthSeries}
                    margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="created"
                      name="New"
                      stroke="#2563eb"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="cumulative"
                      name="Cumulative"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              Organizations by Status
            </h3>
            {organizationStatus.isLoading ? (
              <p className="text-sm text-slate-500">Loading breakdown…</p>
            ) : organizationStatus.isError ? (
              <p role="alert" className="text-sm text-red-600">
                Could not load status breakdown.
              </p>
            ) : breakdown.length === 0 ? (
              <p className="text-sm text-slate-500">No organizations recorded.</p>
            ) : (
              <ul className="space-y-2">
                {breakdown.map((row) => {
                  const count = Number(row.count ?? 0);
                  const pct =
                    totalOrganizations > 0
                      ? Math.round((count / totalOrganizations) * 100)
                      : 0;
                  return (
                    <li key={String(row.status)} className="text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-700">
                          {String(row.status)}
                        </span>
                        <span className="text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section aria-label="Platform analytics" className="space-y-3">
          <h3 className="text-lg font-semibold text-slate-900">
            Platform Analytics
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DistributionChart
              title="Support Tickets by Status"
              rows={distributionRows(charts.supportTicketsByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/support-management/tickets")}
            />
            <DistributionChart
              title="Support Tickets by Priority"
              rows={distributionRows(charts.supportTicketsByPriority)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/support-management/tickets")}
            />
            <DistributionChart
              title="Approvals by Status"
              rows={distributionRows(charts.approvalsByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/approval-management/requests")}
            />
            <DistributionChart
              title="Background Jobs by Status"
              rows={distributionRows(charts.jobsByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() =>
                navigate("/saas-admin/system-administration/background-jobs")
              }
            />
            <DistributionChart
              title="Integrations by Status"
              rows={distributionRows(charts.integrationsByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/integrations/overview")}
            />
            <DistributionChart
              title="Webhook Deliveries by Status"
              rows={distributionRows(charts.webhookDeliveriesByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/integrations/webhooks")}
            />
            <DistributionChart
              title="SLA Compliance"
              rows={distributionRows(charts.slaByStatus)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() =>
                navigate("/saas-admin/system-administration/sla-policies")
              }
            />
            <DistributionChart
              title="Audit Outcomes"
              rows={distributionRows(charts.auditEventsByOutcome)}
              loading={analytics.isLoading}
              error={analytics.isError}
              onOpen={() => navigate("/saas-admin/security-audit/audit-logs")}
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">
            Work Queue
          </h3>
          {workQueue.isLoading ? (
            <p className="text-sm text-slate-500">Loading work queue…</p>
          ) : workQueue.isError ? (
            <p role="alert" className="text-sm text-red-600">
              Could not load the work queue.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <Metric
                label="Pending Approvals"
                value={num(readRecord(wq, "counts", "pendingApprovals"))}
                icon={<ClipboardCheck className="h-4 w-4" />}
                onClick={() =>
                  navigate("/saas-admin/approval-management/requests")
                }
              />
              <Metric
                label="Open Tickets"
                value={num(readRecord(wq, "counts", "openSupportTickets"))}
                icon={<LifeBuoy className="h-4 w-4" />}
                onClick={() =>
                  navigate("/saas-admin/support-management/tickets")
                }
              />
              <Metric
                label="Failed Jobs"
                value={num(readRecord(wq, "counts", "failedJobs"))}
                tone={
                  Number(readRecord(wq, "counts", "failedJobs") ?? 0) > 0
                    ? "danger"
                    : "default"
                }
                icon={<ShieldAlert className="h-4 w-4" />}
                onClick={() =>
                  navigate("/saas-admin/system-administration/background-jobs")
                }
              />
            </div>
          )}
        </section>

        <section
          aria-labelledby="dashboard-activity-title"
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <h3
                id="dashboard-activity-title"
                className="text-lg font-semibold text-slate-900"
              >
                Recent Activity
              </h3>
            </div>
            {canReadAudit ? (
              <Link
                to="/saas-admin/security-audit/audit-logs"
                className="inline-flex min-h-11 items-center text-sm font-medium text-brand-700 hover:underline"
              >
                Open audit log
              </Link>
            ) : null}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <Field label="Search" htmlFor="activity-search">
              <Input
                id="activity-search"
                value={activitySearchDraft}
                onChange={(event) => setActivitySearchDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setQueryParam("activitySearch", activitySearchDraft.trim());
                  }
                }}
                placeholder="Action, resource, or actor"
              />
            </Field>
            <Field label="Resource type" htmlFor="activity-resource">
              <Input
                id="activity-resource"
                value={resourceType}
                onChange={(event) =>
                  setQueryParam("resourceType", event.target.value)
                }
                placeholder="e.g. Organization"
              />
            </Field>
            {canReadAudit ? (
              <Field label="Actor" htmlFor="activity-actor">
                <Select
                  id="activity-actor"
                  value={actorId}
                  disabled={actorsQuery.isLoading}
                  onChange={(event) =>
                    setQueryParam("actorId", event.target.value)
                  }
                >
                  <option value="">All actors</option>
                  {actors.map((actor) => (
                    <option
                      key={String(actor.id)}
                      value={String(actor.id)}
                    >
                      {String(actor.email ?? actor.name ?? actor.id)}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <Field label="Outcome" htmlFor="activity-outcome">
              <Select
                id="activity-outcome"
                value={outcome}
                onChange={(event) =>
                  setQueryParam("outcome", event.target.value)
                }
              >
                <option value="">All outcomes</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILURE">Failure</option>
                <option value="DENIED">Denied</option>
              </Select>
            </Field>
            <Field label="Request ID" htmlFor="activity-request-id">
              <Input
                id="activity-request-id"
                value={requestId}
                onChange={(event) =>
                  setQueryParam("requestId", event.target.value)
                }
                placeholder="Trace request"
              />
            </Field>
            <div className="flex items-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setQueryParam("activitySearch", activitySearchDraft.trim())
                }
                className="min-h-11 w-full"
              >
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                Search activity
              </Button>
            </div>
          </div>
          {actorsQuery.isError && canReadAudit ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              Could not load audit actors.
            </p>
          ) : null}
          {activity.isLoading ? (
            <p className="mt-4 text-sm text-slate-500">Loading activity…</p>
          ) : activity.isError ? (
            <p role="alert" className="mt-4 text-sm text-red-600">
              Could not load recent activity.
            </p>
          ) : events.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No activity matches these filters.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-2">Action</th>
                    <th scope="col" className="px-3 py-2">Resource</th>
                    <th scope="col" className="px-3 py-2">Actor</th>
                    <th scope="col" className="px-3 py-2">Outcome</th>
                    <th scope="col" className="px-3 py-2">Time</th>
                    <th scope="col" className="px-3 py-2">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => {
                    const actor =
                      typeof event.actor === "object" && event.actor
                        ? String(
                            (event.actor as ApiRecord).email ??
                              (event.actor as ApiRecord).name ??
                              "system",
                          )
                        : String(event.actorEmail ?? "system");
                    const when = event.createdAt
                      ? new Date(String(event.createdAt)).toLocaleString()
                      : "—";
                    return (
                      <tr key={String(event.id)}>
                        <td className="px-3 py-3 font-medium text-slate-800">
                          {String(event.action ?? "event")}
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          {String(event.resourceType ?? "—")}
                        </td>
                        <td className="px-3 py-3 text-slate-600">{actor}</td>
                        <td className="px-3 py-3">
                          <StatusBadge
                            status={String(event.outcome ?? "unknown")}
                            variant={
                              String(event.outcome).toUpperCase() === "FAILURE"
                                ? "suspended"
                                : "default"
                            }
                            size="sm"
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                          {when}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedEventId(String(event.id))}
                            className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                            aria-label={`View details for ${String(event.action ?? "event")}`}
                          >
                            Details <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {activityMeta && activityMeta.totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-500">
                Page {activityMeta.page} of {activityMeta.totalPages} ·{" "}
                {activityMeta.total} events
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={activityPage <= 1}
                  onClick={() =>
                    setQueryParam("activityPage", String(activityPage - 1))
                  }
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={activityPage >= activityMeta.totalPages}
                  onClick={() =>
                    setQueryParam("activityPage", String(activityPage + 1))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
          {selectedEventId ? (
            <aside
              aria-labelledby="activity-detail-title"
              className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4
                    id="activity-detail-title"
                    className="font-semibold text-slate-900"
                  >
                    Activity details
                  </h4>
                  {selectedEvent ? (
                    <p className="mt-1 text-sm text-slate-600">
                      {String(selectedEvent.action ?? "event")} ·{" "}
                      {String(selectedEvent.resourceType ?? "resource")} ·{" "}
                      {selectedEventActor}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEventId(null)}
                  className="min-h-11 px-2 text-sm font-medium text-slate-700 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              {selectedEventQuery.isLoading ? (
                <p className="mt-3 text-sm text-slate-500">
                  Loading event details…
                </p>
              ) : selectedEventQuery.isError ? (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  Could not load event details.
                </p>
              ) : selectedEvent ? (
                <>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-slate-700">Outcome</dt>
                      <dd className="text-slate-600">
                        {String(selectedEvent.outcome ?? "—")}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-700">Organization</dt>
                      <dd className="text-slate-600">
                        {selectedEvent.organization &&
                        typeof selectedEvent.organization === "object"
                          ? String(
                              (selectedEvent.organization as ApiRecord).name ??
                                (selectedEvent.organization as ApiRecord).slug ??
                                "—",
                            )
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-700">Request ID</dt>
                      <dd className="break-all text-slate-600">
                        {String(selectedEvent.requestId ?? "—")}
                      </dd>
                      {selectedEvent.requestId ? (
                        <Link
                          to={`/saas-admin/security-audit/audit-logs?requestId=${encodeURIComponent(String(selectedEvent.requestId))}`}
                          className="inline-flex min-h-11 items-center text-xs font-medium text-brand-700 hover:underline"
                        >
                          View correlated audit events
                        </Link>
                      ) : null}
                    </div>
                    <div>
                      <dt className="font-medium text-slate-700">IP address</dt>
                      <dd className="text-slate-600">
                        {String(selectedEvent.ipAddress ?? "—")}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-medium text-slate-700">User agent</dt>
                      <dd className="break-all text-slate-600">
                        {String(selectedEvent.userAgent ?? "—")}
                      </dd>
                    </div>
                    {(["before", "after", "metadata"] as const).map((key) => (
                      <div key={key} className="sm:col-span-2">
                        <dt className="font-medium capitalize text-slate-700">
                          {key === "before"
                            ? "Redacted before state"
                            : key === "after"
                              ? "Redacted after state"
                              : "Redacted metadata"}
                        </dt>
                        <dd className="mt-1">
                          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded bg-white p-3 text-xs text-slate-600">
                            {JSON.stringify(selectedEvent[key] ?? null, null, 2)}
                          </pre>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : null}
            </aside>
          ) : null}
        </section>
      </div>
    </SaasAdminScreen>
  );
}
