import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook } from "@components/common/resource/types";
import {
  useGetDashboardOverviewQuery,
  useGetDashboardIncidentsQuery,
  useGetDashboardWorkloadQuery,
  useGetDashboardActivityQuery,
} from "@services/organizationadmin";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";
import { StatCard } from "@/screens/saas-admin/components/ui/StatCard";
import { LayoutDashboard, LifeBuoy, AlertTriangle, Users } from "lucide-react";

const OVERVIEW_PATH = "/organization/dashboard/organization-overview";
const OPEN_INCIDENTS_PATH = "/organization/dashboard/open-incidents-summary";
const SLA_COMPLIANCE_PATH = "/organization/dashboard/sla-compliance-summary";
const TEAM_WORKLOAD_PATH = "/organization/dashboard/team-workload";
const ASSET_HEALTH_PATH = "/organization/dashboard/asset-and-cmdb-health";
const RECENT_ACTIVITY_PATH = "/organization/dashboard/recent-organization-activity";

const overviewColumns: Column<any>[] = [
  { key: "metric", header: "Metric", render: (row: any) => row.metric },
  { key: "value", header: "Value", render: (row: any) => row.value },
];

const incidentStatusColumns: Column<any>[] = [
  { key: "key", header: "Status", render: (row: any) => row.key },
  { key: "count", header: "Incidents", render: (row: any) => row.count },
];

const workloadColumns: Column<any>[] = [
  {
    key: "assignee",
    header: "Team Member",
    render: (row: any) =>
      [row.assignee?.firstName, row.assignee?.lastName].filter(Boolean).join(" ") ||
      row.assignee?.email ||
      "Unassigned",
  },
  { key: "openIncidents", header: "Open Incidents", render: (row: any) => row.openIncidents ?? 0 },
];

const activityColumns: Column<any>[] = [
  { key: "createdAt", header: "Time", render: (row: any) => row.createdAt ? new Date(row.createdAt).toLocaleString() : "-" },
  { key: "action", header: "Action", render: (row: any) => row.action },
  { key: "actorEmail", header: "Actor", render: (row: any) => row.actorEmail || "-" },
  { key: "resourceType", header: "Resource", render: (row: any) => row.resourceType || "-" },
];

export const dashboardConfigs: ResourceListConfig[] = [
  {
    path: OVERVIEW_PATH,
    title: "Organization Overview",
    description: "Executive summary of organization health and performance",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "metric",
    columns: overviewColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardOverviewQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data;
        if (!data) return [];
        return [
          { metric: "Open Incidents", value: data.incidents?.open ?? 0 },
          { metric: "SLA Breaches", value: data.incidents?.slaBreached ?? 0 },
          { metric: "Open Problems", value: data.problems?.open ?? 0 },
          { metric: "Open Changes", value: data.changes?.open ?? 0 },
          { metric: "Open Service Requests", value: data.requests?.open ?? 0 },
          { metric: "Active Assets", value: data.assets?.total ?? 0 },
          { metric: "Configuration Items", value: data.configurationItems?.total ?? 0 },
          { metric: "Published Knowledge", value: data.knowledge?.published ?? 0 },
          { metric: "Open Major Incidents", value: data.majorIncidents?.open ?? 0 },
          { metric: "Pending Approvals", value: data.approvals?.pending ?? 0 },
        ];
      },
    },
    pageSize: 20,
    stats: [
      {
        key: "openIncidents",
        label: "Open Incidents",
        compute: (rows) => Number(rows.find((r) => r.metric === "Open Incidents")?.value ?? 0),
        color: "default",
        icon: <AlertTriangle className="h-5 w-5" />,
      },
      {
        key: "pendingApprovals",
        label: "Pending Approvals",
        compute: (rows) => Number(rows.find((r) => r.metric === "Pending Approvals")?.value ?? 0),
        color: "warning",
        icon: <LifeBuoy className="h-5 w-5" />,
      },
      {
        key: "slaBreaches",
        label: "SLA Breaches",
        compute: (rows) => Number(rows.find((r) => r.metric === "SLA Breaches")?.value ?? 0),
        color: "info",
        icon: <Users className="h-5 w-5" />,
      },
      {
        key: "openRequests",
        label: "Open Service Requests",
        compute: (rows) => Number(rows.find((r) => r.metric === "Open Service Requests")?.value ?? 0),
        color: "success",
        icon: <LayoutDashboard className="h-5 w-5" />,
      },
    ],
  },
  {
    path: OPEN_INCIDENTS_PATH,
    title: "Open Incidents Summary",
    description: "Incident counts grouped by status from the organization dashboard API",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "key",
    columns: incidentStatusColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardIncidentsQuery),
      serverPagination: false,
      extractRows: (payload: any) => payload?.data?.byStatus ?? [],
    },
    pageSize: 20,
  },
  {
    path: SLA_COMPLIANCE_PATH,
    title: "SLA Breach Summary",
    description: "Open incident and SLA breach counts reported by the backend",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "metric",
    columns: overviewColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardOverviewQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data?.incidents ?? {};
        return [
          { metric: "Open Incidents", value: data.open ?? 0 },
          { metric: "SLA Breaches", value: data.slaBreached ?? 0 },
        ];
      },
    },
    pageSize: 20,
  },
  {
    path: TEAM_WORKLOAD_PATH,
    title: "Team Workload",
    description: "Open incident counts grouped by assigned team member",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "assigneeId",
    columns: workloadColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardWorkloadQuery),
      serverPagination: false,
      extractRows: (payload: any) => payload?.data ?? [],
    },
    pageSize: 20,
  },
  {
    path: ASSET_HEALTH_PATH,
    title: "Asset and CMDB Health",
    description: "CMDB data quality and asset health metrics",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "metric",
    columns: overviewColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardOverviewQuery),
      serverPagination: false,
      extractRows: (payload: any) => {
        const data = payload?.data ?? {};
        return [
          { metric: "Active Assets", value: data.assets?.total ?? 0 },
          { metric: "Configuration Items", value: data.configurationItems?.total ?? 0 },
        ];
      },
    },
    pageSize: 20,
  },
  {
    path: RECENT_ACTIVITY_PATH,
    title: "Recent Organization Activity",
    description: "Latest activity across the organization",
    readPermission: "dashboard.read",
    sectionLabel: "Dashboard",
    rowId: "id",
    columns: activityColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useGetDashboardActivityQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.action} ${row.actorEmail || ""} ${row.resourceType || ""}`,
    pageSize: 20,
  },
];

