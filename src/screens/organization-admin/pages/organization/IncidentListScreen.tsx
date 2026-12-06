import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { BaseScreen } from "@layouts";
import { Button } from "@components/common/ui";
import { Badge } from "@components/common/Badge";
import {
  useListIncidentQuery,
  type Incident,
} from "@services/organizationadmin/incidentsApi";

const STATUS_VARIANT: Record<string, VariantType> = {
  new: "info",
  in_progress: "active",
  resolved: "success",
  closed: "muted",
  reopened: "warning",
};

const PRIORITY_VARIANT: Record<string, VariantType> = {
  critical: "default",
  high: "warning",
  medium: "warning",
  low: "info",
};

type VariantType =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted"
  | "outline"
  | "active"
  | "pending"
  | "suspended"
  | "archived"
  | "inactive"
  | "draft"
  | "published"
  | "disabled"
  | "enabled";

export function IncidentListScreen() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const status = params.get("status") ?? "";
  const priorityKey = params.get("priorityKey") ?? "";
  const search = params.get("search") ?? "";
  const requestedPage = Number(params.get("page") ?? 1);
  const page = Number.isInteger(requestedPage) && requestedPage > 0
    ? requestedPage
    : 1;

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useListIncidentQuery({
    status: status || undefined,
    priorityKey: priorityKey || undefined,
    q: search || undefined,
    page,
    limit: 20,
  });

  const incidents: Incident[] = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const handleCreate = () => {
    navigate("/organization/incident-management/all-incidents/create");
  };

  const handleRowClick = (id: string) => {
    navigate(`/organization/incident-management/all-incidents/${id}`);
  };

  if (error) {
    return (
      <BaseScreen
        title="Incidents"
        description="Manage and track incident records across your organization"
        errorState={{
          title: "Failed to load incidents",
          message: error instanceof Error ? error.message : "Unknown error",
          onRetry: refetch,
        }}
      >
        <div>Error loading incidents</div>
      </BaseScreen>
    );
  }

  return (
    <BaseScreen
      title="Incidents"
      description="Manage and track incident records across your organization"
      breadcrumbs={[
        { label: "Service Delivery" },
        { label: "Incidents" },
      ]}
      primaryAction={{
        label: "New Incident",
        onClick: handleCreate,
        variant: "primary",
      }}
      secondaryActions={[
        { label: "Refresh", onClick: refetch, variant: "ghost" },
      ]}
    >
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="relative flex-1 md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search incidents by number or title…"
              value={search}
              onChange={(event) => {
                setParams((prev) => {
                  prev.set("search", event.target.value);
                  prev.set("page", "1");
                  return prev;
                });
              }}
              onBlur={(event) => {
                setParams((prev) => {
                  prev.set("search", event.target.value);
                  prev.set("page", "1");
                  return prev;
                });
              }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={status}
              onChange={(event) => {
                setParams((prev) => {
                  prev.set("status", event.target.value);
                  prev.set("page", "1");
                  return prev;
                });
              }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
            >
              <option value="">All Status</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="reopened">Reopened</option>
            </select>
            <select
              value={priorityKey}
              onChange={(event) => {
                setParams((prev) => {
                  prev.set("priorityKey", event.target.value);
                  prev.set("page", "1");
                  return prev;
                });
              }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
            >
              <option value="">All Priority</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <th className="px-4 py-3 w-[100px]">Number</th>
                <th className="px-4 py-3 w-[300px]">Title</th>
                <th className="px-4 py-3 w-[150px]">Category</th>
                <th className="px-4 py-3 w-[100px]">Priority</th>
                <th className="px-4 py-3 w-[120px]">Status</th>
                <th className="px-4 py-3 w-[150px]">Assignee</th>
                <th className="px-4 py-3 w-[150px]">Created</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500 text-sm">
                    Loading incidents…
                  </td>
                </tr>
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500 text-sm">
                    No incidents found
                  </td>
                </tr>
              ) : (
                incidents.map((incident) => (
                  <tr
                    key={incident.id}
                    onClick={() => handleRowClick(incident.id)}
                    className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer group transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">
                      {incident.number}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 truncate max-w-[200px]">
                      {incident.title}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 truncate max-w-[120px]">
                      {incident.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={PRIORITY_VARIANT[incident.priorityKey?.toLowerCase() || "low"] || "default"}>
                        {incident.priorityKey || "—"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={STATUS_VARIANT[incident.statusKey?.toLowerCase() || "new"] || "default"}>
                        {incident.statusKey || "—"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 truncate max-w-[120px]">
                      {incident.assignee
                        ? `${incident.assignee.firstName} ${incident.assignee.lastName}`
                        : "Unassigned"}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {new Date(incident.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <div className="flex items-center justify-between pt-4">
            <span className="text-xs text-slate-500">
              Showing {incidents.length} of {total} incidents
            </span>
            <div className="flex gap-2">
              <button
                disabled={params.get("page") === "1"}
                onClick={() => {
                  setParams((prev) => {
                    prev.set("page", String(Math.max(1, Number(prev.get("page") || 1) - 1)));
                    return prev;
                  });
                }}
                className="px-3 py-1 border border-slate-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => {
                  setParams((prev) => {
                    prev.set("page", String(Number(prev.get("page") || 1) + 1));
                    return prev;
                  });
                }}
                className="px-3 py-1 border border-slate-300 rounded text-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </BaseScreen>
  );
}

export default IncidentListScreen;