import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Bell,
  AlertTriangle,
  Gauge,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useGetDashboardOverviewQuery,
  useListIncidentQuery,
  useListMajorIncidentQuery,
  useListAnnouncementQuery,
  useListOnCallScheduleQuery,
} from "@services/organizationadmin";
import { apiErrorMessage } from "@services/http";

const PRIORITY_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "muted"> = {
  CRITICAL: "danger",
  P1: "danger",
  HIGH: "warning",
  P2: "warning",
  MEDIUM: "info",
  P3: "info",
  LOW: "muted",
  P4: "muted",
};

export function OperationsNOCScreen() {
  const navigate = useNavigate();
  const [view, setView] = useState<"events" | "alerts" | "health">("events");

  const overviewQuery = useGetDashboardOverviewQuery();
  const incidentsQuery = useListIncidentQuery({ limit: 15 });
  const majorQuery = useListMajorIncidentQuery({ limit: 10 });
  const announcementsQuery = useListAnnouncementQuery({ limit: 10 });
  const onCallQuery = useListOnCallScheduleQuery({ limit: 10 });

  const openIncidents = overviewQuery.data?.data?.incidents?.open;
  const incidents = (incidentsQuery.data?.data ?? []) as Array<{
    id: string;
    number?: string;
    title?: string;
    priorityKey?: string;
    statusKey?: string;
    createdAt?: string;
  }>;
  const majorIncidents = (majorQuery.data?.data ?? []) as Array<{
    id: string;
    title?: string;
    severity?: string;
    status?: string;
    createdAt?: string;
  }>;
  const announcements = (announcementsQuery.data?.data ?? []) as Array<{
    id: string;
    title?: string;
    severity?: string;
    isActive?: boolean;
  }>;
  const onCallSchedules = (onCallQuery.data?.data ?? []) as Array<{
    id: string;
    name?: string;
    timezone?: string;
  }>;
  const queryErrors = [
    ["Dashboard metrics", overviewQuery.error],
    ["Incidents", incidentsQuery.error],
    ["Major incidents", majorQuery.error],
    ["Announcements", announcementsQuery.error],
    ["On-call schedules", onCallQuery.error],
  ].filter((entry): entry is [string, NonNullable<typeof entry[1]>] => Boolean(entry[1]));
  const isLoading = [
    overviewQuery.isLoading,
    incidentsQuery.isLoading,
    majorQuery.isLoading,
    announcementsQuery.isLoading,
    onCallQuery.isLoading,
  ].some(Boolean);

  const criticalIncidents = incidents.filter((inc) =>
    ["CRITICAL", "HIGH", "P1", "P2"].includes(
      (inc.priorityKey ?? "").toUpperCase(),
    ),
  );

  return (
    <BaseScreen
      title="Operations / NOC Workspace"
      description="Live operational incidents, major incident alerts, announcements and on-call coverage"
      breadcrumbs={[{ label: "Operations" }, { label: "NOC Workspace" }]}
      backTo="/organization"
      backLabel="Back to Home"
      loading={isLoading}
      primaryAction={{
        label: "Declare Major Incident",
        onClick: () =>
          navigate("/organization/incident-management/major-incident-management"),
      }}
    >
      <div className="space-y-6">
        {queryErrors.map(([label, error]) => (
          <div
            key={label}
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {label}: {apiErrorMessage(error)}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <Button
            size="sm"
            variant={view === "events" ? "primary" : "outline"}
            onClick={() => setView("events")}
          >
            <Bell className="h-4 w-4 mr-1.5" />
            Operational Queue ({incidents.length})
          </Button>
          <Button
            size="sm"
            variant={view === "alerts" ? "primary" : "outline"}
            onClick={() => setView("alerts")}
          >
            <AlertTriangle className="h-4 w-4 mr-1.5" />
            Critical & Major Alerts ({majorIncidents.length + criticalIncidents.length})
          </Button>
          <Button
            size="sm"
            variant={view === "health" ? "primary" : "outline"}
            onClick={() => setView("health")}
          >
            <Gauge className="h-4 w-4 mr-1.5" />
            Announcements & On-Call
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {view === "events" && (
              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Active Operational Incidents
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live incidents requiring NOC triage and monitoring
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate("/organization/incident-management/all-incidents")
                    }
                  >
                    View All <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
                <div className="divide-y divide-slate-100">
                  {incidentsQuery.error ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      Incidents could not be loaded.
                    </div>
                  ) : incidents.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No active operational incidents
                    </div>
                  ) : (
                    incidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                        onClick={() =>
                          navigate(
                            `/organization/incident-management/all-incidents/${inc.id}`,
                          )
                        }
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-500">
                              {inc.number ?? inc.id.slice(0, 8)}
                            </span>
                            <Badge
                              variant={
                                PRIORITY_VARIANT[
                                  (inc.priorityKey ?? "").toUpperCase()
                                ] || "default"
                              }
                            >
                              {inc.priorityKey ?? "MEDIUM"}
                            </Badge>
                            <Badge variant="info">
                              {inc.statusKey ?? "OPEN"}
                            </Badge>
                          </div>
                          <div className="text-sm font-medium text-slate-900 mt-1">
                            {inc.title || "Untitled Incident"}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {view === "alerts" && (
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-white">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      Major Incidents
                    </h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          "/organization/incident-management/major-incident-management",
                        )
                      }
                    >
                      Manage Major Incidents
                    </Button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {majorQuery.error ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        Major incidents could not be loaded.
                      </div>
                    ) : majorIncidents.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        No active major incidents
                      </div>
                    ) : (
                      majorIncidents.map((mi) => (
                        <div
                          key={mi.id}
                          className="p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                          onClick={() =>
                            navigate(
                              `/organization/incident-management/major-incident-management/${mi.id}`,
                            )
                          }
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <ShieldAlert className="h-4 w-4 text-red-500" />
                              <Badge variant="danger">
                                {mi.severity ?? "SEV1"}
                              </Badge>
                              <Badge variant="warning">
                                {mi.status ?? "ACTIVE"}
                              </Badge>
                            </div>
                            <div className="text-sm font-medium text-slate-900 mt-1">
                              {mi.title ?? mi.id}
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-400" />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      High / Critical Priority Incidents
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {incidentsQuery.error ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        Incidents could not be loaded.
                      </div>
                    ) : criticalIncidents.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        No high or critical incidents
                      </div>
                    ) : (
                      criticalIncidents.map((inc) => (
                        <div
                          key={inc.id}
                          className="p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                          onClick={() =>
                            navigate(
                              `/organization/incident-management/all-incidents/${inc.id}`,
                            )
                          }
                        >
                          <div className="text-sm font-medium text-slate-900">
                            {inc.number ?? inc.id.slice(0, 8)} — {inc.title}
                          </div>
                          <Badge variant="danger">{inc.priorityKey}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {view === "health" && (
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h2 className="text-base font-semibold text-slate-900 mb-3">
                    Service Announcements & Outage Notices
                  </h2>
                  {announcementsQuery.error ? (
                    <p className="text-sm text-slate-500">
                      Announcements could not be loaded.
                    </p>
                  ) : announcements.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No service announcements found.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {announcements.map((a) => (
                        <div
                          key={a.id}
                          className="p-3 rounded border border-slate-100 bg-slate-50 flex items-center justify-between"
                        >
                          <span className="text-sm font-medium text-slate-800">
                            {a.title}
                          </span>
                          <Badge variant={a.isActive ? "warning" : "muted"}>
                            {a.severity ?? (a.isActive ? "Active" : "Inactive")}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-semibold text-slate-900">
                      On-Call Schedules
                    </h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate("/organization/teams-on-call/on-call-schedules")
                      }
                    >
                      Manage On-Call
                    </Button>
                  </div>
                  {onCallQuery.error ? (
                    <p className="text-sm text-slate-500">
                      On-call schedules could not be loaded.
                    </p>
                  ) : onCallSchedules.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No on-call schedules configured.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {onCallSchedules.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 rounded border border-slate-100 bg-slate-50 flex items-center justify-between text-sm"
                        >
                          <span className="font-medium text-slate-800">
                            {s.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {s.timezone ?? "UTC"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-4">
                Live Operational Metrics
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Open Incidents</div>
                  <div className="text-xl font-semibold text-slate-900">
                    {openIncidents ?? incidents.length}
                  </div>
                </div>
                <div className="rounded-lg bg-red-50 p-3">
                  <div className="text-xs text-red-700">Major Incidents</div>
                  <div className="text-xl font-semibold text-red-900">
                    {majorIncidents.length}
                  </div>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <div className="text-xs text-amber-700">Critical / High</div>
                  <div className="text-xl font-semibold text-amber-900">
                    {criticalIncidents.length}
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3">
                  <div className="text-xs text-emerald-700">On-Call Schedules</div>
                  <div className="text-xl font-semibold text-emerald-900">
                    {onCallSchedules.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                NOC Shortcuts
              </h3>
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() =>
                  navigate("/organization/cmdb-assets/discovery/discovery-configuration")
                }
              >
                Discovery & CMDB Sync <Clock className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() =>
                  navigate("/organization/notifications-communications/organization-announcements")
                }
              >
                Service Announcements <Bell className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </BaseScreen>
  );
}

export default OperationsNOCScreen;
