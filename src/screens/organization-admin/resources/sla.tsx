import type { ResourceListConfig } from "@components/common/resource/types";
import { asQueryHook, asMutationHook } from "@components/common/resource/types";
import {
  useListSlaPolicyQuery,
  useListEscalationRuleQuery,
  useListBusinessCalendarQuery,
  useCreateSlaPolicyMutation,
  useCreateEscalationRuleMutation,
  useCreateBusinessCalendarMutation,
} from "@services/organizationadmin";
import { statusColumn } from "./columns";
import { safeJsonParse } from "@/utils/format";
import type { Column } from "@/screens/saas-admin/components/ui/DataTable";

const POLICY_PATH = "/organization/sla-service-performance/sla-policies";
const ESCALATION_PATH = "/organization/sla-service-performance/escalation-rules";
const CAL_PATH = "/organization/sla-service-performance/business-calendars";

const policyColumns: Column<any>[] = [
  { key: "name", header: "SLA Policy", render: (row: any) => row.name },
  { key: "serviceLevels", header: "Service levels", render: (row: any) => JSON.stringify(row.serviceLevels ?? []) },
  { key: "settings", header: "Settings", render: (row: any) => JSON.stringify(row.settings ?? {}) },
  statusColumn<any>("status"),
];

const escColumns: Column<any>[] = [
  { key: "name", header: "Escalation Rule", render: (row: any) => row.name },
  { key: "trigger", header: "Trigger", render: (row: any) => row.trigger || "-" },
  { key: "thresholdMinutes", header: "Threshold (min)", render: (row: any) => row.thresholdMinutes ?? "-" },
  { key: "actions", header: "Actions", render: (row: any) => JSON.stringify(row.actions ?? []) },
  { key: "target", header: "Target", render: (row: any) => row.targetUser?.displayName || row.targetGroup?.name || "-" },
  statusColumn<any>("status"),
];

const calColumns: Column<any>[] = [
  { key: "name", header: "Calendar", render: (row: any) => row.name },
  { key: "timezone", header: "Timezone", render: (row: any) => row.timezone },
  { key: "isDefault", header: "Default", render: (row: any) => row.isDefault ? "Yes" : "No" },
  statusColumn<any>("status"),
];

export const slaConfigs: ResourceListConfig[] = [
  {
    path: POLICY_PATH,
    title: "SLA Policies",
    description: "Service level agreements and targets",
    readPermission: "sla.read",
    sectionLabel: "SLA & Service Performance",
    rowId: "id",
    columns: policyColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListSlaPolicyQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    filters: [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "Active", value: "ACTIVE" },
          { label: "Paused", value: "PAUSED" },
          { label: "Breached", value: "BREACHED" },
          { label: "Met", value: "MET" },
        ],
      },
    ],
    pageSize: 20,
    detailPath: (row: any) => `${POLICY_PATH}/${row.id}`,
    create: {
      title: "Create SLA Policy",
      description: "Create a new SLA policy.",
      permission: "sla.manage",
      fields: [
        { key: "name", label: "Policy name", type: "text", required: true },
        { key: "status", label: "Status (DRAFT / ACTIVE / INACTIVE)", type: "text" },
        { key: "description", label: "Description", type: "textarea" },
        { key: "serviceLevels", label: "Service levels (JSON array)", type: "textarea" },
        { key: "settings", label: "Settings (JSON object)", type: "textarea" },
        { key: "isDefault", label: "Default policy", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateSlaPolicyMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        status: values.status,
        description: values.description,
        serviceLevels: safeJsonParse<Record<string, unknown>[]>(values.serviceLevels, []),
        settings: safeJsonParse<Record<string, unknown>>(values.settings, {}),
        isDefault: values.isDefault === true,
      }),
      successMessage: "SLA policy created",
    },
  },
  {
    path: ESCALATION_PATH,
    title: "Escalation Rules",
    description: "SLA breach escalation rules",
    readPermission: "sla.read",
    sectionLabel: "SLA & Service Performance",
    rowId: "id",
    columns: escColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListEscalationRuleQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name} ${row.trigger || ""}`,
    pageSize: 20,
    detailPath: (row: any) => `${ESCALATION_PATH}/${row.id}`,
    create: {
      title: "Create Escalation Rule",
      description: "Create a new escalation rule.",
      permission: "sla.manage",
      fields: [
        { key: "name", label: "Rule name", type: "text", required: true },
        { key: "trigger", label: "Trigger", type: "text", required: true },
        { key: "thresholdMinutes", label: "Threshold (minutes)", type: "number", required: true },
        { key: "slaPolicyId", label: "SLA policy ID", type: "text" },
        { key: "actions", label: "Actions (JSON array)", type: "textarea" },
        { key: "isEnabled", label: "Enabled", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateEscalationRuleMutation),
      buildBody: (values: Record<string, unknown>) => ({
        name: values.name,
        trigger: values.trigger,
        thresholdMinutes: Number(values.thresholdMinutes),
        slaPolicyId: values.slaPolicyId,
        actions: safeJsonParse<Record<string, unknown>[]>(values.actions, []),
        isEnabled: values.isEnabled === true,
      }),
      successMessage: "Escalation rule created",
    },
  },
  {
    path: CAL_PATH,
    title: "Business Calendars",
    description: "Business hours and holiday calendars",
    readPermission: "sla.read",
    sectionLabel: "SLA & Service Performance",
    rowId: "id",
    columns: calColumns,
    source: {
      kind: "api",
      useList: asQueryHook(useListBusinessCalendarQuery),
      serverPagination: true,
      extractRows: (p: any) => p?.data ?? [],
      extractTotal: (p: any) => p?.meta?.total,
    },
    searchable: (row: any) => `${row.name}`,
    pageSize: 20,
    detailPath: (row: any) => `${CAL_PATH}/${row.id}`,
    create: {
      title: "Create Calendar",
      description: "Create a new business calendar.",
      permission: "sla.manage",
      fields: [
        { key: "name", label: "Calendar name", type: "text", required: true },
        { key: "timezone", label: "Timezone", type: "text", required: true },
        { key: "isDefault", label: "Default calendar", type: "boolean" },
      ],
      useCreate: asMutationHook(useCreateBusinessCalendarMutation),
      buildBody: (values: Record<string, unknown>) => ({ name: values.name, timezone: values.timezone, isDefault: values.isDefault === true }),
      successMessage: "Calendar created",
    },
  },
];