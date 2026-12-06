import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListChangeQuery,
  useListChangeTypeQuery,
  useListChangeTemplateQuery,
  useListChangeWindowQuery,
  useCreateChangeMutation,
  useCreateChangeTypeMutation,
  useCreateChangeTemplateMutation,
  useCreateChangeWindowMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const CHANGES_PATH = "/organization/change-management/all-change-requests";
const TYPES_PATH = "/organization/change-management/change-models-and-templates";
const WINDOWS_PATH = "/organization/change-management/change-calendar";

const changeColumns: Column<any>[] = [
  { key: "id", header: "ID", render: (row: any) => row.id },
  { key: "title", header: "Title", render: (row: any) => row.title },
  { key: "changeTypeKey", header: "Type", render: (row: any) => row.changeTypeKey || "-" },
  { key: "riskKey", header: "Risk", render: (row: any) => row.riskKey || "-" },
  statusColumn<any>("statusKey"),
  { key: "assignee", header: "Assignee", render: (row: any) => row.assignee?.displayName || "Unassigned" },
  { key: "plannedStartAt", header: "Planned Start", render: (row: any) => row.plannedStartAt ? new Date(row.plannedStartAt).toLocaleString() : "-" },
];

const typeColumns: Column<any>[] = [
  { key: "name", header: "Change Type", render: (row: any) => row.name },
  { key: "description", header: "Description", render: (row: any) => row.description || "" },
  { key: "riskLevel", header: "Default Risk", render: (row: any) => row.riskLevel || "-" },
  statusColumn<any>("status"),
];

const templateColumns: Column<any>[] = [
  { key: "name", header: "Template", render: (row: any) => row.name },
  { key: "type", header: "Type", render: (row: any) => row.type?.name || "-" },
  { key: "description", header: "Description", render: (row: any) => row.description || "" },
  statusColumn<any>("status"),
];

const windowColumns: Column<any>[] = [
  { key: "name", header: "Window", render: (row: any) => row.name },
  { key: "startAt", header: "Start", render: (row: any) => row.startAt ? new Date(row.startAt).toLocaleString() : "-" },
  { key: "endAt", header: "End", render: (row: any) => row.endAt ? new Date(row.endAt).toLocaleString() : "-" },
  { key: "recurrence", header: "Recurrence", render: (row: any) => row.recurrence || "One-time" },
  statusColumn<any>("status"),
];

export const changesConfigs: ResourceListConfig[] = [
  {
    path: CHANGES_PATH,
    title: "All Change Requests",
    description: "Change requests and approval workflow",
    readPermission: "changes.read",
    sectionLabel: "Change Management",
    rowId: "id",
    columns: changeColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListChangeQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.id} ${row.title} ${row.changeTypeKey || ""}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "New", value: "new" },
          { label: "Approved", value: "approved" },
          { label: "Implementing", value: "implementing" },
          { label: "Completed", value: "completed" },
          { label: "Closed", value: "closed" },
          { label: "Rejected", value: "rejected" },
          { label: "Rolled back", value: "rolled_back" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${CHANGES_PATH}/${row.id}`,
    create: {
      title: "Create Change Request",
      description: "Create a new change request.",
      permission: "changes.create",
      fields: [
        { key: "title", label: "Title", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "changeTypeKey", label: "Change type key", type: "text" },
        { key: "riskKey", label: "Risk key", type: "text" },
      ],
      useCreate: asMutationHook(useCreateChangeMutation),
      buildBody: (values: Record<string, unknown>) => ({ title: values.title, description: values.description, changeTypeKey: values.changeTypeKey, riskKey: values.riskKey }),
      successMessage: "Change request created",
    },
  },
  {
    path: TYPES_PATH,
    title: "Change Models and Templates",
    description: "Change models, types and risk definitions",
    readPermission: "change_configuration.read",
    sectionLabel: "Change Management",
    rowId: "id",
    columns: typeColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListChangeTypeQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.description || ""}`,
    pageSize: 20,
    detailPath: (row: any) => `${TYPES_PATH}/${row.id}`,
    create: {
      title: "Create Change Type",
      description: "Create a change model with default risk settings.",
      permission: "change_configuration.manage",
      fields: [
        { key: "name", label: "Type name", type: "text", required: true },
        { key: "code", label: "Code", type: "text", required: true },
        { key: "description", label: "Description", type: "textarea" },
        { key: "riskLevel", label: "Risk level (LOW / MEDIUM / HIGH / CRITICAL)", type: "text" },
        { key: "requiresApproval", label: "Requires approval", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateChangeTypeMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        code: values.code,
        description: values.description,
        riskLevel: values.riskLevel || undefined,
        requiresApproval: values.requiresApproval === true,
      }),
      successMessage: "Change type created",
    },
  },
  {
    path: WINDOWS_PATH,
    title: "Change Calendar",
    description: "Maintenance windows and blackout periods",
    readPermission: "change_calendar.read",
    sectionLabel: "Change Management",
    rowId: "id",
    columns: windowColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListChangeWindowQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    pageSize: 20,
    detailPath: (row: any) => `${WINDOWS_PATH}/${row.id}`,
    create: {
      title: "Create Change Window",
      description: "Create a maintenance window or blackout period.",
      permission: "change_calendar.manage",
      fields: [
        { key: "name", label: "Window name", type: "text", required: true },
        { key: "startAt", label: "Start time", type: "text", required: true },
        { key: "endAt", label: "End time", type: "text", required: true },
        { key: "windowType", label: "Window type (MAINTENANCE / BLACKOUT)", type: "text" },
        { key: "recurrence", label: "Recurrence", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
      ],
      useCreate: asMutationHook(useCreateChangeWindowMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, startAt: values.startAt, endAt: values.endAt, windowType: values.windowType, recurrence: values.recurrence, description: values.description }),
      successMessage: "Change window created",
    },
  },
];