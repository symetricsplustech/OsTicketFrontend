import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListMajorIncidentQuery,
  useCreateMajorIncidentMutation,
  useResolveMajorIncidentMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const MAJOR_PATH = "/organization/incident-management/major-incident-management";

const majorColumns: Column<any>[] = [
  { key: "id", header: "ID", render: (row: any) => row.id },
  { key: "title", header: "Title", render: (row: any) => row.title },
  { key: "impactSummary", header: "Impact", render: (row: any) => row.impactSummary || "-" },
  statusColumn<any>("status"),
  { key: "commander", header: "Incident Commander", render: (row: any) => row.commander?.displayName || "Unassigned" },
  { key: "startedAt", header: "Started", render: (row: any) => row.startedAt ? new Date(row.startedAt).toLocaleString() : "-" },
];

export const majorIncidentsConfigs: ResourceListConfig[] = [
  {
    path: MAJOR_PATH,
    title: "Major Incident Management",
    description: "Major incident tracking, declaration and communication",
    readPermission: "major_incidents.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: majorColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListMajorIncidentQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.id} ${row.title}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "Declared", value: "DECLARED" },
          { label: "Investigating", value: "INVESTIGATING" },
          { label: "Monitoring", value: "MONITORING" },
          { label: "Resolved", value: "RESOLVED" },
          { label: "Closed", value: "CLOSED" },
        ],
      },
      {
        key: "severity",
        label: "Severity",
        type: "select",
        options: [
          { label: "Critical", value: "CRITICAL" },
          { label: "High", value: "HIGH" },
          { label: "Medium", value: "MEDIUM" },
          { label: "Low", value: "LOW" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${MAJOR_PATH}/${row.id}`,
    actions: [
      {
        label: "Resolve",
        permission: "major_incidents.manage",
        useAction: asMutationHook(useResolveMajorIncidentMutation),
        buildArg: (row: any) => ({ id: row.id, body: {} }),
        show: (row: any) => row.status === "DECLARED",
        successMessage: "Major incident resolved",
      },
    ],
    create: {
      title: "Declare Major Incident",
      description: "Declare a new major incident.",
      permission: "major_incidents.manage",
      fields: [
        { key: "title", label: "Title", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "impactSummary", label: "Impact summary", type: "textarea", required: true },
      ],
      useCreate: asMutationHook(useCreateMajorIncidentMutation),
      buildBody: (values: Record<string, unknown>) => ({
        title: values.title,
        description: values.description,
        impactSummary: values.impactSummary,
      }),
      successMessage: "Major incident declared",
    },
  },
];
