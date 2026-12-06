import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  LayoutDashboard,
  Ticket,
  Users,
  Wrench,
} from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useGetDashboardActivityQuery,
  useGetDashboardIncidentsQuery,
  useGetDashboardOverviewQuery,
  useGetDashboardTrendsQuery,
  useGetDashboardWorkloadQuery,
} from "@services/organizationadmin/reportingApi";
import { apiErrorMessage } from "@services/http";

type DashboardView = "overview" | "incidents" | "sla" | "changes" | "requests";

const TABS: { id: DashboardView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "incidents", label: "Incidents", icon: Ticket },
  { id: "sla", label: "SLA", icon: Clock },
  { id: "changes", label: "Changes", icon: Wrench },
  { id: "requests", label: "Requests", icon: Ticket },
];

function formatActivityAction(action: string): string {
  return action
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function OperationalDashboardScreen() {
  const navigate = useNavigate();
  const [view, setView] = useState<DashboardView>("overview");
  const overviewQuery = useGetDashboardOverviewQuery();
  const incidentsQuery = useGetDashboardIncidentsQuery();
  const workloadQuery = useGetDashboardWorkloadQuery();
  const trendsQuery = useGetDashboardTrendsQuery();
  const activityQuery = useGetDashboardActivityQuery({ limit: 8 });

  const overview = overviewQuery.data?.data;
  const incidents = incidentsQuery.data?.data;
  const workload = workloadQuery.data?.data ?? [];
  const trends = trendsQuery.data?.data ?? [];
  const activities = activityQuery.data?.data ?? [];
  const errors = [
    overviewQuery.error,
    incidentsQuery.error,
    workloadQuery.error,
    trendsQuery.error,
    activityQuery.error,
  ].filter(Boolean);
  const isLoading =
    overviewQuery.isLoading ||
    incidentsQuery.isLoading ||
    workloadQuery.isLoading ||
    trendsQuery.isLoading ||
    activityQuery.isLoading;

  const refresh = () => {
    void Promise.all([
      overviewQuery.refetch(),
      incidentsQuery.refetch(),
      workloadQuery.refetch(),
      trendsQuery.refetch(),
      activityQuery.refetch(),
    ]);
  };

  const metrics = overview
    ? [
        {
          label: "Open Incidents",
          value: overview.incidents.open,
          icon: AlertTriangle,
          style: "text-red-600",
        },
        {
          label: "Open Requests",
          value: overview.requests.open,
          icon: Ticket,
          style: "text-blue-600",
        },
        {
          label: "Open Changes",
          value: overview.changes.open,
          icon: Wrench,
          style: "text-amber-600",
        },
        {
          label: "SLA Breaches",
          value: overview.incidents.slaBreached,
          icon: Clock,
          style: "text-orange-600",
        },
        {
          label: "Assets",
          value: overview.assets.total,
          icon: BarChart3,
          style: "text-slate-600",
        },
        {
          label: "Pending Approvals",
          value: overview.approvals.pending,
          icon: Users,
          style: "text-purple-600",
        },
      ]
    : [];
  const maxTrendValue = Math.max(
    1,
    ...trends.flatMap((trend) => [trend.created, trend.resolved]),
  );

  return (
    <BaseScreen
      title="Operational Dashboard"
      description="Organization metrics, ticket activity and workload from live service data"
      breadcrumbs={[{ label: "Dashboard" }]}
      backTo="/organization"
      backLabel="Back to Home"
      primaryAction={{ label: "Refresh", onClick: refresh, disabled: isLoading }}
    >
      <div className="space-y-6">
        {errors.map((error, index) => (
          <div
            key={index}
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {apiErrorMessage(error)}
          </div>
        ))}

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              size="sm"
              variant={view === id ? "primary" : "outline"}
              aria-pressed={view === id}
              onClick={() => setView(id)}
            >
              <Icon className="mr-1.5 h-4 w-4" />
              {label}
            </Button>
          ))}
        </div>

        {isLoading && !overview ? (
          <p role="status" className="py-8 text-center text-sm text-slate-500">
            Loading organization metrics…
          </p>
        ) : null}

        {view === "overview" && overview ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metrics.map(({ label, value, icon: Icon, style }) => (
                <div
                  key={label}
                  className="rounded-lg border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        {label}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">
                        {value.toLocaleString()}
                      </p>
                    </div>
                    <Icon aria-hidden="true" className={`h-7 w-7 ${style}`} />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-sm font-semibold text-slate-800">
                  Recent Activity
                </h2>
                {activityQuery.isLoading ? (
                  <p className="text-sm text-slate-500">Loading activity…</p>
                ) : activities.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {activities.map((activity) => (
                      <li key={activity.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-800">
                            {formatActivityAction(activity.action)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(activity.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {activity.actorEmail || "System"} · {activity.resourceType}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No recorded activity.
                  </p>
                )}
              </section>

              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-sm font-semibold text-slate-800">
                  Incident Trends · 14 Days
                </h2>
                {trends.length > 0 ? (
                  <ul className="space-y-3">
                    {trends.map((trend) => (
                      <li key={trend.date} className="grid grid-cols-[5rem_1fr] gap-3">
                        <span className="text-xs text-slate-500">
                          {new Date(`${trend.date}T00:00:00`).toLocaleDateString()}
                        </span>
                        <div
                          className="space-y-1"
                          aria-label={`${trend.created} incidents created, ${trend.resolved} resolved`}
                        >
                          <div className="h-2 rounded bg-blue-100">
                            <div
                              className="h-2 rounded bg-blue-600"
                              style={{
                                width: `${(trend.created / maxTrendValue) * 100}%`,
                              }}
                            />
                          </div>
                          <div className="h-2 rounded bg-emerald-100">
                            <div
                              className="h-2 rounded bg-emerald-600"
                              style={{
                                width: `${(trend.resolved / maxTrendValue) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No trend data available.
                  </p>
                )}
                <div className="mt-4 flex gap-4 text-xs text-slate-600">
                  <span><Badge variant="info">Created</Badge></span>
                  <span><Badge variant="success">Resolved</Badge></span>
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-sm font-semibold text-slate-800">
                  Assigned Incident Workload
                </h2>
                {workload.length > 0 ? (
                  <ul className="space-y-3">
                    {workload.map((entry) => (
                      <li
                        key={entry.assigneeId ?? "unassigned"}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="text-sm text-slate-700">
                          {entry.assignee
                            ? `${entry.assignee.firstName} ${entry.assignee.lastName}`.trim() ||
                              entry.assignee.email
                            : "Unassigned"}
                        </span>
                        <Badge variant="info">{entry.openIncidents} open</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No assigned incident workload.
                  </p>
                )}
              </section>

              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-sm font-semibold text-slate-800">
                  Organization Snapshot
                </h2>
                <dl className="grid grid-cols-2 gap-4">
                  <div><dt className="text-xs text-slate-500">Open Problems</dt><dd className="text-lg font-semibold">{overview.problems.open}</dd></div>
                  <div><dt className="text-xs text-slate-500">Major Incidents</dt><dd className="text-lg font-semibold">{overview.majorIncidents.open}</dd></div>
                  <div><dt className="text-xs text-slate-500">Configuration Items</dt><dd className="text-lg font-semibold">{overview.configurationItems.total}</dd></div>
                  <div><dt className="text-xs text-slate-500">Published Knowledge</dt><dd className="text-lg font-semibold">{overview.knowledge.published}</dd></div>
                </dl>
                <p className="mt-4 text-xs text-slate-500">
                  Updated {new Date(overview.generatedAt).toLocaleString()}
                </p>
              </section>
            </div>

            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="mb-4 text-sm font-semibold text-slate-800">
                Quick Actions
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => navigate("/organization/service-desk/create-ticket")}>
                  Create Ticket
                </Button>
                <Button variant="outline" onClick={() => navigate("/organization/incident-management/all-incidents")}>
                  View Incidents
                </Button>
                <Button variant="outline" onClick={() => setView("sla")}>
                  SLA Breaches
                </Button>
                <Button variant="outline" onClick={() => navigate("/organization/approvals/all-approvals")}>
                  Pending Approvals
                </Button>
              </div>
            </section>
          </>
        ) : null}

        {view === "incidents" && incidents ? (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-800">
              Incident Summary
            </h2>
            <dl className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><dt className="text-xs text-slate-500">Total</dt><dd className="text-xl font-semibold">{incidents.total}</dd></div>
              <div><dt className="text-xs text-slate-500">Breached</dt><dd className="text-xl font-semibold">{incidents.breached}</dd></div>
              <div><dt className="text-xs text-slate-500">Reopened</dt><dd className="text-xl font-semibold">{incidents.reopened}</dd></div>
              <div><dt className="text-xs text-slate-500">Open</dt><dd className="text-xl font-semibold">{overview?.incidents.open ?? "—"}</dd></div>
            </dl>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">By Status</h3>
                <ul className="space-y-2">
                  {incidents.byStatus.map((entry) => (
                    <li key={entry.key} className="flex justify-between text-sm">
                      <span>{entry.key}</span><Badge variant="outline">{entry.count}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">By Priority</h3>
                <ul className="space-y-2">
                  {incidents.byPriority.map((entry) => (
                    <li key={entry.key} className="flex justify-between text-sm">
                      <span>{entry.key}</span><Badge variant="outline">{entry.count}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ) : null}

        {view === "sla" && overview ? (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">SLA Risk</h2>
            <p className="text-3xl font-bold text-orange-700">
              {overview.incidents.slaBreached.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Open incidents currently flagged as SLA-breached.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/organization/sla-service-performance/sla-policies")}
            >
              Review SLA Policies
            </Button>
          </section>
        ) : null}

        {view === "changes" && overview ? (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">Open Changes</h2>
            <p className="text-3xl font-bold text-amber-700">{overview.changes.open}</p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/organization/change-management/all-change-requests")}
            >
              View Change Requests
            </Button>
          </section>
        ) : null}

        {view === "requests" && overview ? (
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">Open Service Requests</h2>
            <p className="text-3xl font-bold text-blue-700">{overview.requests.open}</p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/organization/request-management/all-service-requests")}
            >
              View Service Requests
            </Button>
          </section>
        ) : null}
      </div>
    </BaseScreen>
  );
}

export default OperationalDashboardScreen;
