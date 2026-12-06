import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListIncidentQuery,
  useListIncidentCategoryQuery,
  useListIncidentPriorityQuery,
  useListResolutionCodeQuery,
  useCreateIncidentMutation,
  useCreateIncidentCategoryMutation,
  useCreateIncidentPriorityMutation,
  useCreateResolutionCodeMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const INCIDENTS_PATH = "/organization/incident-management/all-incidents";
const CAT_PATH = "/organization/incident-management/incident-categories";
const PRI_PATH = "/organization/incident-management/impact-and-urgency-matrix";
const RES_PATH = "/organization/incident-management/incident-resolution-codes";

const incidentColumns: Column<any>[] = [
  { key: "id", header: "ID", render: (row: any) => row.id },
  { key: "title", header: "Title", render: (row: any) => row.title },
  { key: "category", header: "Category", render: (row: any) => row.category?.name || "-" },
  { key: "priorityKey", header: "Priority", render: (row: any) => row.priorityKey ? String(row.priorityKey).toUpperCase() : "-" },
  statusColumn<any>("statusKey"),
  { key: "assignee", header: "Assignee", render: (row: any) => row.assignee?.displayName || "Unassigned" },
  { key: "createdAt", header: "Created", render: (row: any) => row.createdAt ? new Date(row.createdAt).toLocaleString() : "-" },
];

const catColumns: Column<any>[] = [
  { key: "name", header: "Category", render: (row: any) => row.name },
  { key: "code", header: "Code", render: (row: any) => row.code },
  { key: "description", header: "Description", render: (row: any) => row.description || "" },
  { key: "parentId", header: "Parent ID", render: (row: any) => row.parentId || "—" },
  statusColumn<any>("status"),
];

const priColumns: Column<any>[] = [
  { key: "name", header: "Priority", render: (row: any) => row.name },
  { key: "key", header: "Key", render: (row: any) => row.key },
  { key: "level", header: "Level", render: (row: any) => row.level },
  { key: "responseMinutes", header: "Response (min)", render: (row: any) => row.responseMinutes ?? "—" },
  { key: "resolveMinutes", header: "Resolve (min)", render: (row: any) => row.resolveMinutes ?? "—" },
  { key: "color", header: "Color", render: (row: any) => row.color || "—" },
  statusColumn<any>("status"),
];

const resColumns: Column<any>[] = [
  { key: "code", header: "Code", render: (row: any) => row.code },
  { key: "label", header: "Resolution", render: (row: any) => row.label },
  { key: "description", header: "Description", render: (row: any) => row.description || "" },
  statusColumn<any>("status"),
];

export const incidentsConfigs: ResourceListConfig[] = [
  {
    path: INCIDENTS_PATH,
    title: "All Incidents",
    description: "Incident list and operational oversight",
    readPermission: "incidents.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: incidentColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListIncidentQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.id} ${row.title} ${row.category?.name || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "New", value: "new" },
          { label: "In Progress", value: "in_progress" },
          { label: "Resolved", value: "resolved" },
          { label: "Closed", value: "closed" },
          { label: "Reopened", value: "reopened" },
        ],
      },
      {
        key: "priorityKey",
        label: "Priority",
        type: "select",
        options: [
          { label: "Critical", value: "critical" },
          { label: "High", value: "high" },
          { label: "Medium", value: "medium" },
          { label: "Low", value: "low" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${INCIDENTS_PATH}/${row.id}`,
    create: {
      title: "Create Incident",
      description: "Create a new incident.",
      permission: "incidents.create",
      fields: [
        { key: "title", label: "Title", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "categoryId", label: "Category ID", type: "text" },
        { key: "priorityKey", label: "Priority key", type: "text" },
      ],
      useCreate: asMutationHook(useCreateIncidentMutation),
      buildBody: (values: Record<string, unknown>) => ({ title: values.title, description: values.description, categoryId: values.categoryId, priorityKey: values.priorityKey }),
      successMessage: "Incident created",
    },
  },
  {
    path: CAT_PATH,
    title: "Incident Categories",
    description: "Incident categorization hierarchy",
    readPermission: "incident_configuration.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: catColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListIncidentCategoryQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.description || ""}`,
    pageSize: 20,
    detailPath: (row: any) => `${CAT_PATH}/${row.id}`,
    create: {
      title: "Create Category",
      description: "Create a new incident category.",
      permission: "incident_configuration.manage",
      fields: [
        { key: "name", label: "Category name", type: "text", required: true },
        { key: "code", label: "Code", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "parentId", label: "Parent category ID", type: "text" },
      ],
      useCreate: asMutationHook(useCreateIncidentCategoryMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, code: values.code, description: values.description, parentId: values.parentId }),
      successMessage: "Category created",
    },
  },
  {
    path: PRI_PATH,
    title: "Impact and Urgency Matrix",
    description: "Priority mapping from impact and urgency",
    readPermission: "incident_configuration.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: priColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListIncidentPriorityQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    pageSize: 20,
    detailPath: (row: any) => `${PRI_PATH}/${row.id}`,
    create: {
      title: "Create Priority",
      description: "Create a new priority level.",
      permission: "incident_configuration.manage",
      fields: [
        { key: "name", label: "Priority name", type: "text", required: true },
        { key: "key", label: "Key", type: "text", required: true },
        { key: "level", label: "Level", type: "number" },
        { key: "responseMinutes", label: "Response time (min)", type: "number" },
        { key: "resolveMinutes", label: "Resolve time (min)", type: "number" },
        { key: "color", label: "Color", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateIncidentPriorityMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        key: values.key,
        level: values.level === "" ? undefined : Number(values.level),
        responseMinutes: values.responseMinutes === "" ? undefined : Number(values.responseMinutes),
        resolveMinutes: values.resolveMinutes === "" ? undefined : Number(values.resolveMinutes),
        color: values.color,
        description: values.description,
      }),
      successMessage: "Priority created",
    },
  },
  {
    path: RES_PATH,
    title: "Incident Resolution Codes",
    description: "Standard resolution codes for incident closure",
    readPermission: "incident_configuration.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: resColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListResolutionCodeQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.code} ${row.label}`,
    pageSize: 20,
    detailPath: (row: any) => `${RES_PATH}/${row.id}`,
    create: {
      title: "Create Resolution Code",
      description: "Create a new resolution code.",
      permission: "incident_configuration.manage",
      fields: [
        { key: "code", label: "Code", type: "text", required: true },
        { key: "label", label: "Label", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateResolutionCodeMutation),
      buildBody: (values: Record<string, unknown>) => ({ code: values.code, label: values.label, description: values.description }),
      successMessage: "Resolution code created",
    },
  },
  {
    path: "/organization/incident-management/priority-mapping",
    title: "Priority Mapping",
    description: "Priority mapping from impact and urgency",
    readPermission: "incident_configuration.read",
    sectionLabel: "Incident Management",
    rowId: "id",
    columns: priColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListIncidentPriorityQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    pageSize: 20,
    detailPath: (row: any) => `/organization/incident-management/priority-mapping/${row.id}`,
  },
];